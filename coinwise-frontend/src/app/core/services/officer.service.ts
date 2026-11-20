import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, UserResponse, CreateOfficerRequest } from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class OfficerService {
  private readonly baseUrl = `${environment.apiBaseUrl}/admin/officers`;

  constructor(private http: HttpClient) {}

  public getAllOfficers(search?: string): Observable<ApiResponse<UserResponse[]>> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<ApiResponse<UserResponse[]>>(this.baseUrl, { params });
  }

  public createOfficer(request: CreateOfficerRequest): Observable<ApiResponse<UserResponse>> {
    return this.http.post<ApiResponse<UserResponse>>(this.baseUrl, request);
  }
}
