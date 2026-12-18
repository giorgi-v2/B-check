import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Box } from '../../../components/box/box';
import { Cards } from '../cards';
import { CurrencyCode } from '../../../data';
import { Transactions } from '../../transactions/transactions';

@Component({
  imports: [Box, FormsModule],
  selector: 'app-card-balance',
  styleUrl: './card-balance.scss',
  templateUrl: './card-balance.html',
})
export class CardBalance {
  protected readonly cards = inject(Cards).cards;
  private readonly transactions = inject(Transactions).transactions;
  readonly selectedCardId = input<number | 'all'>('all');
  readonly showChart = input(false);
  protected readonly currency = signal<CurrencyCode>('GEL');
  protected readonly monthLabel = new Date().toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });

  protected readonly totalBalance = computed(() => {
    let total = 0;
    for (const card of this.cards()) {
      const selectedCardId = this.selectedCardId();
      if (selectedCardId !== 'all' && card.id !== selectedCardId) {
        continue;
      }
      for (const account of card.accounts) {
        if (account.currency === this.currency()) {
          total += account.amount;
        }
      }
    }
    return total;
  });

  protected readonly monthlyTransactions = computed(() => {
    const now = new Date();
    return this.transactions().filter((transaction) => {
      if (transaction.currency !== this.currency() || transaction.status !== 'completed') {
        return false;
      }
      if (transaction.date.getMonth() !== now.getMonth() || transaction.date.getFullYear() !== now.getFullYear()) {
        return false;
      }
      const selectedCardId = this.selectedCardId();
      return selectedCardId === 'all' || transaction.cardId === selectedCardId;
    });
  });

  protected readonly income = computed(() => {
    let total = 0;
    for (const transaction of this.monthlyTransactions()) {
      if (transaction.type === 'income') {
        total += transaction.amount;
      }
    }
    return total;
  });

  protected readonly spent = computed(() => {
    let total = 0;
    for (const transaction of this.monthlyTransactions()) {
      if (transaction.type === 'outcome') {
        total += transaction.amount;
      }
    }
    return total;
  });

  protected readonly incomeShare = computed(() => {
    const total = this.income() + this.spent();
    return total > 0 ? this.income() / total * 100 : 0;
  });
}
