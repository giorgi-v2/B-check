import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Card } from '../../data';

type ApiCard = Omit<Card, 'id' | 'expirationDate'> & {
  id: string;
  expirationDate: string;
};

@Injectable({ providedIn: 'root' })
export class CardsApiService {
  private readonly http = inject(HttpClient);
  private readonly url = 'http://localhost:3000/cards';

  getAll(): Observable<Card[]> {
    return this.http.get<ApiCard[]>(this.url).pipe(
      map((cards) =>
        cards.map((card) => ({
          ...card,
          id: Number(card.id),
          expirationDate: new Date(card.expirationDate),
        })),
      ),
    );
  }
}