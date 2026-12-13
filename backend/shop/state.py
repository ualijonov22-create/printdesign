"""Joriy foydalanuvchi ko'rishga haqli bo'lgan barcha ma'lumot (frontend shuni keshlaydi)."""
from django.conf import settings
from django.db.models import Q

from .catalog import rules, setting
from .models import Collection, Complaint, Design, Log, Message, Notification, Order, Review, User


def ms(moment):
    return int(moment.timestamp() * 1000)


def revision():
    return setting('rev', '0')


def user_json(user, viewer):
    data = {'id': str(user.id), 'name': user.name, 'role': user.role}
    public = ('brand', 'about', 'social') if user.role == 'brand' else ('address', 'hours')
    data.update({key: user.profile.get(key, '') for key in public if user.role in ('brand', 'print')})
    if viewer and (viewer.id == user.id or viewer.role == 'admin'):
        data.update({key: value for key, value in user.profile.items()
                     if key not in ('favs', 'liked', 'team', 'addresses', 'channels', 'events')})
        data.update(email=user.email, phone=user.phone, avatar=user.avatar,
                    approved=user.approved, blocked=not user.is_active)
        if user.employer_id:
            data['employee'] = True
    return data


def visible_orders(user):
    if not user:
        return Order.objects.none()
    user = user.account
    if user.role == 'admin':
        return Order.objects.all()
    if user.role == 'print':
        return Order.objects.filter(printer=user) if user.approved else Order.objects.none()
    return Order.objects.filter(owner=user)


def order_json(order, viewer):
    data = {
        'id': order.code, 'owner': str(order.owner_id), 'printer': str(order.printer_id or ''),
        'status': order.status, 'items': order.items, 'total': order.total, 'delivery': order.delivery,
        'region': order.region, 'address': order.address, 'pay': order.pay, 'track': order.track,
        'problem': order.problem, 'history': order.history, 'created': ms(order.created),
    }
    if viewer.role != 'print':  # to'lov ma'lumoti bosmaxonaga kerak emas
        data.update(receipt=order.receipt, payNote=order.pay_note)
    return data


def design_json(design, viewer):
    data = {
        'id': design.id, 'owner': str(design.owner_id), 'author': design.owner.name, 'name': design.name,
        'public': design.public, 'pid': design.pid, 'color': design.color, 'size': design.size,
        'previews': design.previews, 'sides': design.sides, 'updated': ms(design.updated),
    }
    return data


def team_json(owner):
    return [{'id': str(u.id), 'name': u.name, 'phone': u.phone, 'job': u.profile.get('job', ''), 'perms': u.perms}
            for u in owner.staff.filter(is_active=True).order_by('id')]


def build(request):
    actor = request.user if request.user.is_authenticated else None
    me = actor.account if actor else None
    is_admin = bool(actor and actor.role == 'admin')
    orders = list(visible_orders(actor).order_by('-id'))
    order_ids = [o.id for o in orders]
    users = User.objects.all() if is_admin else User.objects.filter(
        Q(id=me.id if me else None) | Q(role='brand', is_active=True, employer=None)
        | Q(role='print', approved=True))
    mine = Q(owner=me) if me else Q(pk__in=[])
    design_filter = Q() if is_admin else (Q(public=True) | mine)
    profile = actor.profile if actor else {}
    codes = {o.id: o.code for o in orders}
    complaints = Complaint.objects.filter(order_id__in=order_ids).order_by('-id') if actor and actor.role != 'print' else []

    people = [user_json(u, me) for u in users]
    if actor and actor.employer:
        # xodim saytda brend hisobi sifatida ishlaydi, lekin ism va ruxsatlar o'ziniki
        for person in people:
            if person['id'] == str(me.id):
                person.clear()
                person.update(user_json(actor, actor), id=str(me.id),
                              staff={'perms': actor.perms, 'brand': me.name})
    data = {
        'v': revision(),
        'debug': settings.DEMO,
        'bot': settings.TELEGRAM_BOT_USERNAME if settings.TELEGRAM_BOT_TOKEN else '',
        'session': str(me.id) if me else None,
        'users': people,
        'orders': [order_json(o, actor) for o in orders],
        'complaints': [{'id': str(c.id), 'order': codes[c.order_id], 'text': c.text, 'answer': c.answer,
                        'resolved': c.resolved, 'at': ms(c.created)} for c in complaints],
        'payment': {'card': settings.PAYMENT_CARD, 'holder': settings.PAYMENT_HOLDER, 'note': '',
                    **setting('payment', {})} if me else {},
        'content': setting('content', {}),
        'designs': [design_json(d, me) for d in
                    Design.objects.filter(design_filter).select_related('owner').order_by('-updated')[:200]],
        'reviews': [{
            'id': str(r.id), 'order': f'PD-{1000 + r.order_id}' if r.order_id else None,
            'printer': str(r.printer_id or ''), 'pid': r.pid, 'stars': r.stars, 'text': r.text, 'who': r.who,
            'demo': r.demo, 'photo': r.photo, 'reply': r.reply, 'helpful': len(r.voters), 'at': ms(r.created),
        } for r in Review.objects.order_by('id')],
        'voted': [str(r.id) for r in Review.objects.all() if actor and actor.id in r.voters],
        'chat': [{
            'order': codes[m.order_id], 'from': str(m.sender.employer_id or m.sender_id), 'who': m.sender.name,
            'text': m.text, 'img': m.img, 'at': ms(m.created),
        } for m in Message.objects.filter(order_id__in=order_ids).select_related('sender').order_by('id')],
        'notes': [{'text': n.text, 'at': ms(n.created)} for n in
                  (Notification.objects.filter(user=me).order_by('-id')[:30] if me else [])],
        'log': [{'who': l.who, 'text': l.text, 'at': ms(l.created)} for l in
                (Log.objects.order_by('-id')[:100] if is_admin else [])],
        'collections': [{'id': str(c.id), 'owner': str(c.owner_id), 'name': c.name, 'pids': c.pids}
                        for c in Collection.objects.order_by('id')],
        'rules': rules() if is_admin else {k: v for k, v in rules().items() if k != 'commission'},
        'custom_products': setting('custom_products', []),
        'overrides': setting('overrides', {}),
        'favs': profile.get('favs', []), 'liked': profile.get('liked', []),
        'team': team_json(me) if actor and actor.role == 'brand' and not actor.employer else [],
        'channels': profile.get('channels', ['site', 'tg']), 'events': profile.get('events', ['pay', 'status', 'chat']),
    }
    if me:
        data[f'addr_{me.id}'] = me.profile.get('addresses', [])
    return data
