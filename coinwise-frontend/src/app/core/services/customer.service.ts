import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, CustomerResponse, CreateCustomerRequest, UpdateCustomerRequest } from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private readonly baseUrl = `${environment.apiBaseUrl}/customers`;

  constructor(private http: HttpClient) {}

  public getMyProfile(): Observable<ApiResponse<CustomerResponse>> {
    return this.http.get<ApiResponse<CustomerResponse>>(`${this.baseUrl}/me`);
  }

  public updateMyProfile(request: UpdateCustomerRequest): Observable<ApiResponse<CustomerResponse>> {
    return this.http.put<ApiResponse<CustomerResponse>>(`${this.baseUrl}/me`, request);
  }

  public getAllCustomers(search?: string): Observable<ApiResponse<CustomerResponse[]>> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<ApiResponse<CustomerResponse[]>>(this.baseUrl, { params });
  }

  public getCustomerById(id: number): Observable<ApiResponse<CustomerResponse>> {
    return this.http.get<ApiResponse<CustomerResponse>>(`${this.baseUrl}/${id}`);
  }

  public createCustomer(request: CreateCustomerRequest): Observable<ApiResponse<CustomerResponse>> {
    return this.http.post<ApiResponse<CustomerResponse>>(this.baseUrl, request);
  }

  public updateCustomer(id: number, request: UpdateCustomerRequest): Observable<ApiResponse<CustomerResponse>> {
    return this.http.put<ApiResponse<CustomerResponse>>(`${this.baseUrl}/${id}`, request);
  }
}
