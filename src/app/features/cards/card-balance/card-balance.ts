import { Component, computed, inject, input } from '@angular/core';
import { Box } from '../../../components/box/box';
import { Cards } from '../cards';

@Component({
  imports: [Box],
  selector: 'app-card-balance',
  styleUrl: './card-balance.scss',
  templateUrl: './card-balance.html',
})
export class CardBalance {protected readonly cards = inject(Cards).cards;

protected totalBalance = computed(() => {
  let total = 0;

  for (const card of this.cards()) {
    for (const account of card.accounts) {
      if (account.currency === 'GEL') {
        total += account.amount;
      }
    }
  }

  return total;
});}
