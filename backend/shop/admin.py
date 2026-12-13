from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Collection, Design, Log, Order, Review, User


@admin.register(User)
class PrintDesignUserAdmin(UserAdmin):
    list_display = ('name', 'phone', 'role', 'approved', 'is_active')
    list_filter = ('role', 'approved', 'is_active')
    search_fields = ('name', 'phone', 'email')
    fieldsets = UserAdmin.fieldsets + (('PrintDesign', {'fields': ('name', 'phone', 'role', 'approved', 'employer', 'perms')}),)


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('code', 'owner', 'printer', 'status', 'total', 'created')
    list_filter = ('status', 'printer')


@admin.register(Design)
class DesignAdmin(admin.ModelAdmin):
    list_display = ('name', 'owner', 'pid', 'public', 'updated')


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('who', 'pid', 'stars', 'demo', 'created')


admin.site.register([Collection, Log])
