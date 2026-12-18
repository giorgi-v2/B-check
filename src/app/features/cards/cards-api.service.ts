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
  create(card: Card): Observable<Card> {
  const request: ApiCard = {
    ...card,
    id: String(card.id),
    expirationDate: card.expirationDate.toISOString(),
  };

  return this.http.post<ApiCard>(this.url, request).pipe(
    map((savedCard) => ({
      ...savedCard,
      id: Number(savedCard.id),
      expirationDate: new Date(savedCard.expirationDate),
    })),
  );
}
rename(id: number, name: string): Observable<string> {
  return this.http.patch<ApiCard>(`${this.url}/${id}`, { name }).pipe(
    map((savedCard) => savedCard.name),
  );
}
delete(id: number): Observable<void> {
  return this.http.delete<void>(`${this.url}/${id}`);
}
update(card: Card): Observable<Card> {
  const request: ApiCard = {
    ...card,
    id: String(card.id),
    expirationDate: card.expirationDate.toISOString(),
  };

  return this.http.patch<ApiCard>(`${this.url}/${card.id}`, request).pipe(
    map((savedCard) => ({
      ...savedCard,
      id: Number(savedCard.id),
      expirationDate: new Date(savedCard.expirationDate),
    })),
  );
}
}
