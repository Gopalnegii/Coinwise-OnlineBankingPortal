import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { RoleType } from '../models/api.models';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], { replaceUrl: true });
    return false;
  }

  const expectedRoles = route.data?.['roles'] as RoleType[] | undefined;
  if (expectedRoles && expectedRoles.length > 0) {
    if (!authService.hasAnyRole(expectedRoles)) {
      // Redirect to proper role dashboard if unauthorized
      const user = authService.currentUserValue;
      if (user?.role === 'CUSTOMER') {
        router.navigate(['/customer/dashboard'], { replaceUrl: true });
      } else if (user?.role === 'BANK_OFFICER') {
        router.navigate(['/officer/dashboard'], { replaceUrl: true });
      } else if (user?.role === 'SUPER_ADMIN') {
        router.navigate(['/admin/dashboard'], { replaceUrl: true });
      } else {
        router.navigate(['/login'], { replaceUrl: true });
      }
      return false;
    }
  }

  return true;
};

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    const user = authService.currentUserValue;
    if (user?.role === 'CUSTOMER') {
      router.navigate(['/customer/dashboard'], { replaceUrl: true });
    } else if (user?.role === 'BANK_OFFICER') {
      router.navigate(['/officer/dashboard'], { replaceUrl: true });
    } else if (user?.role === 'SUPER_ADMIN') {
      router.navigate(['/admin/dashboard'], { replaceUrl: true });
    }
    return false;
  }

  return true;
};
