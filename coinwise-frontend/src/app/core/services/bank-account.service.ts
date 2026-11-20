import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AccountResponse, BalanceResponse, CreateAccountRequest } from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class BankAccountService {
  private readonly baseUrl = `${environment.apiBaseUrl}/accounts`;

  constructor(private http: HttpClient) {}

  public getMyAccount(): Observable<ApiResponse<AccountResponse>> {
    return this.http.get<ApiResponse<AccountResponse>>(`${this.baseUrl}/me`);
  }

  public getMyBalance(): Observable<ApiResponse<BalanceResponse>> {
    return this.http.get<ApiResponse<BalanceResponse>>(`${this.baseUrl}/me/balance`);
  }

  public getAccountById(id: number): Observable<ApiResponse<AccountResponse>> {
    return this.http.get<ApiResponse<AccountResponse>>(`${this.baseUrl}/${id}`);
  }

  public getAccountBalance(id: number): Observable<ApiResponse<BalanceResponse>> {
    return this.http.get<ApiResponse<BalanceResponse>>(`${this.baseUrl}/${id}/balance`);
  }

  public createAccount(request: CreateAccountRequest): Observable<ApiResponse<AccountResponse>> {
    return this.http.post<ApiResponse<AccountResponse>>(this.baseUrl, request);
  }
}
