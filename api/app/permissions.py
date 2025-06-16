# permissions.py
from rest_framework import permissions

class IsNeighbour(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user and request.user.role == 'Neighbour'

class IsJournalist(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user and request.user.role == 'Journalist'
    
class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user and request.user.role == 'Admin'
