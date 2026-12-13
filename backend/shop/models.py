from django.contrib.auth.models import AbstractUser
from django.db import models

ROLES = [('user', 'Foydalanuvchi'), ('brand', 'Brend'), ('print', 'Bosmaxona'), ('admin', 'Administrator')]
STATUSES = [
    ('new', 'Yangi'), ('await', "To'lov kutilmoqda"), ('paid', "To'landi"), ('check', 'Fayl tekshirilmoqda'),
    ('sent', 'Bosmaxonaga yuborildi'), ('making', 'Ishlab chiqarilmoqda'), ('qc', 'Sifat nazorati'),
    ('shipped', "Jo'natildi"), ('done', 'Yetkazildi'), ('problem', 'Dizaynda muammo'),
    ('cancel', 'Bekor qilindi'), ('return', 'Qaytarildi'),
]


class User(AbstractUser):
    """username sifatida telefon raqami saqlanadi."""
    name = models.CharField(max_length=80)
    phone = models.CharField(max_length=13, unique=True)
    role = models.CharField(max_length=8, choices=ROLES, default='user')
    approved = models.BooleanField(default=True)
    avatar = models.TextField(blank=True)
    profile = models.JSONField(default=dict, blank=True)
    # brend xodimi: qaysi brendga tegishli va unga nima mumkin ('design', 'order')
    employer = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='staff')
    perms = models.JSONField(default=list, blank=True)

    @property
    def account(self):
        """Xodim brend nomidan ishlaydi, qolganlar o'zi uchun."""
        return self.employer or self

    def save(self, *args, **kwargs):
        if self.is_superuser:
            self.role = 'admin'
            self.phone = self.phone or self.username[:13]
            self.name = self.name or self.username
        super().save(*args, **kwargs)


class Design(models.Model):
    id = models.CharField(primary_key=True, max_length=24)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='designs')
    name = models.CharField(max_length=60)
    public = models.BooleanField(default=False)
    pid = models.CharField(max_length=24)
    color = models.CharField(max_length=12)
    size = models.CharField(max_length=16)
    sides = models.JSONField(default=dict)
    previews = models.JSONField(default=dict)
    updated = models.DateTimeField(auto_now=True)
    reminded = models.BooleanField(default=False)


class Order(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='orders')
    printer = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='jobs')
    status = models.CharField(max_length=8, choices=STATUSES, default='await')
    items = models.JSONField()
    total = models.PositiveIntegerField()
    delivery = models.CharField(max_length=10)
    region = models.CharField(max_length=40, blank=True)
    address = models.CharField(max_length=200)
    pay = models.CharField(max_length=60)
    track = models.CharField(max_length=40, blank=True)
    problem = models.CharField(max_length=500, blank=True)
    history = models.JSONField(default=list)
    created = models.DateTimeField(auto_now_add=True)
    receipt = models.CharField(max_length=80, blank=True)
    pay_note = models.CharField(max_length=300, blank=True)
    reminded = models.BooleanField(default=False)

    @property
    def code(self):
        return f'PD-{1000 + self.pk}'


class Review(models.Model):
    order = models.ForeignKey(Order, null=True, blank=True, on_delete=models.CASCADE)
    printer = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+')
    pid = models.CharField(max_length=24)
    stars = models.PositiveSmallIntegerField()
    text = models.CharField(max_length=800, blank=True)
    who = models.CharField(max_length=80)
    demo = models.BooleanField(default=False)
    reply = models.CharField(max_length=500, blank=True)
    photo = models.CharField(max_length=80, blank=True)
    voters = models.JSONField(default=list, blank=True)
    created = models.DateTimeField(auto_now_add=True)


class Message(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE)
    text = models.CharField(max_length=1000, blank=True)
    img = models.TextField(blank=True)
    created = models.DateTimeField(auto_now_add=True)


class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notes')
    text = models.CharField(max_length=200)
    created = models.DateTimeField(auto_now_add=True)


class Log(models.Model):
    who = models.CharField(max_length=80)
    text = models.CharField(max_length=200)
    created = models.DateTimeField(auto_now_add=True)


class Collection(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='collections')
    name = models.CharField(max_length=60)
    pids = models.JSONField(default=list)


class Setting(models.Model):
    """Admin o'zgartiradigan narsalar: rules, custom_products, overrides."""
    key = models.CharField(primary_key=True, max_length=30)
    value = models.JSONField()


class SmsCode(models.Model):
    phone = models.CharField(primary_key=True, max_length=13)
    code = models.CharField(max_length=6)
    expires = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)


class LoginLock(models.Model):
    login = models.CharField(primary_key=True, max_length=80)
    fails = models.PositiveSmallIntegerField(default=0)
    until = models.DateTimeField(null=True, blank=True)


class Complaint(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='complaints')
    text = models.CharField(max_length=800)
    answer = models.CharField(max_length=800, blank=True)
    resolved = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)


class Blob(models.Model):
    """Yuklangan rasm va shriftlar. Manzili: /media/<id>"""
    id = models.CharField(primary_key=True, max_length=40)
    data = models.TextField()


class TelegramChat(models.Model):
    """Bot orqali raqamini ulashgan foydalanuvchi."""
    phone = models.CharField(primary_key=True, max_length=13)
    chat_id = models.BigIntegerField()
