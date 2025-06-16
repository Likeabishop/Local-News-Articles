from django.contrib import admin
from django.contrib.auth.models import Group
from django.contrib.sites.models import Site
from app.models import Admin, Journalist, User

# Unregister default models you don't need
admin.site.unregister(Group)
admin.site.unregister(Site)  # Unregister Site model from admin

class UserAdmin(admin.ModelAdmin):
    list_display = [ 'email', 'first_name', 'last_name', 'role']
    
    ordering = ['email']
    
    exclude = ('user_permissions', 'groups', 'last_login')

    # Modify form to exclude "Neighbour" from the choices
    def formfield_for_choice_field(self, db_field, request, **kwargs):
        if db_field.name == 'role':
            kwargs['choices'] = [choice for choice in User.role_choices if choice[0] != 'Neighbour']
        return super().formfield_for_choice_field(db_field, request, **kwargs)
    
    def save_model(self, request, obj, form, change):
        if change:  # Editing an existing user
            if 'password' in form.changed_data:  # Password has been changed
                obj.set_password(obj.password)
        else:  # Creating a new user
            obj.set_password(obj.password)
        super().save_model(request, obj, form, change)
        
        if obj.role == 'Admin':
            current_admin = Admin.objects.filter(user=request.user).first()
            Admin.objects.get_or_create(user=obj, defaults={'created_by': current_admin})

        
        # After saving the user, check if the role is "Journalist"
        if obj.role == 'Journalist':
            admin_user = Admin.objects.get(user=request.user)  # Get the admin associated with the current logged-in user
            journalist, created = Journalist.objects.get_or_create(user=obj, defaults={'admin': admin_user})
            if not created:
                journalist.admin = admin_user  # Update if it already existed
                journalist.save()


class ProfileAdmin(admin.ModelAdmin):
    list_editable = ['verified']
    list_display = ['user']

admin.site.register(User, UserAdmin)