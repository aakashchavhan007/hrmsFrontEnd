import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UserServiceService {
  private userSubject = new BehaviorSubject<any>(null);
  user$ = this.userSubject.asObservable();

  setUser(user: any) {
    localStorage.setItem('currentUser', JSON.stringify(user));
    this.userSubject.next(user); // 🔥 trigger subscribers
  }

  getUser() {
    return JSON.parse(localStorage.getItem('currentUser') || '{}');
  }

}
