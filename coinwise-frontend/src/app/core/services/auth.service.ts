import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthResponse, LoginRequest, RoleType } from '../models/api.models';

const TOKEN_KEY = 'coinwise_token';
const USER_KEY = 'coinwise_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  private currentUserSubject = new BehaviorSubject<AuthResponse | null>(this.getUserFromStorage());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  public get currentUserValue(): AuthResponse | null {
    return this.currentUserSubject.value;
  }

  public get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  public isAuthenticated(): boolean {
    return !!this.token && !!this.currentUserValue;
  }

  public hasRole(role: RoleType): boolean {
    return this.currentUserValue?.role === role;
  }

  public hasAnyRole(roles: RoleType[]): boolean {
    return !!this.currentUserValue && roles.includes(this.currentUserValue.role);
  }

  public login(credentials: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    // Backend LoginRequest supports username field as identifier
    const payload = {
      username: credentials.username || credentials.usernameOrEmail,
      password: credentials.password
    };

    return this.http.post<ApiResponse<AuthResponse>>(`${this.baseUrl}/login`, payload).pipe(
      tap(res => {
        if (res.success && res.data) {
          localStorage.setItem(TOKEN_KEY, res.data.token);
          localStorage.setItem(USER_KEY, JSON.stringify(res.data));
          this.currentUserSubject.next(res.data);
        }
      })
    );
  }

  public logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUserSubject.next(null);
  }

  private getUserFromStorage(): AuthResponse | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
}
