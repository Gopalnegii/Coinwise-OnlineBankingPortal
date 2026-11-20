import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, TransactionResponse, TransferRequest } from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class TransferService {
  private readonly baseUrl = `${environment.apiBaseUrl}/transfers`;

  constructor(private http: HttpClient) {}

  public initiateTransfer(request: TransferRequest): Observable<ApiResponse<TransactionResponse>> {
    return this.http.post<ApiResponse<TransactionResponse>>(this.baseUrl, request);
  }
}
