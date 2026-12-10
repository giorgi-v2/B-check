import { CanActivateFn, Router } from '@angular/router';
import { Cards } from '../cards/cards';
import { inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';

export const hasCardGuard: CanActivateFn = () => {
  const cards = inject(Cards);
  const router = inject(Router);

  return cards.initialLoad$.pipe(
    map(() => (cards.cardCount() > 0 ? true : router.createUrlTree(['/my-cards']))),
    catchError(() => of(router.createUrlTree(['/my-cards']))),
  );
};
