import { inject, Injectable, signal } from '@angular/core';
import { Card, Transaction } from '../../data';
import { Cards } from '../cards/cards';
import { CardsApiService } from '../cards/cards-api.service';
import { catchError, map, Observable, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class Transactions {
  private readonly transactionList = signal<Transaction[]>([]);
  readonly transactions = this.transactionList.asReadonly();
  private readonly cardsService = inject(Cards);
  private readonly cardsApi = inject(CardsApiService);

  restore(transactions: Transaction[]) {
    this.transactionList.set(transactions);
  }

  add(transaction: Transaction) {
    this.transactionList.update((transactions) => [...transactions, transaction]);
  }

  createTransaction(transaction: Transaction): Observable<boolean> {
    const validAmount = Number.isFinite(transaction.amount) && transaction.amount > 0;
    if (!validAmount || !Number.isFinite(transaction.date.getTime())) {
      alert('Enter a valid amount and date.');
      return of(false);
    }
    if (this.transactions().length > 0) {
      const newId = Math.max(...this.transactions().map((x) => x.id)) + 1;
      transaction.id = newId;
    } else {
      transaction.id = 1;
    }
    const card = this.cardsService.cards().find((x) => x.id === transaction.cardId);
    if (!card) {
      alert('we cant create a transaction');
      return of(false);
    }
    const cardAccount = card.accounts.find((x) => x.currency === transaction.currency);
    if (!cardAccount) {
      alert('your card does not support this currency');
      return of(false);
    }
    if (transaction.type === 'outcome' && transaction.amount > cardAccount.amount) {
      alert('There is not enough balance on account');
      return of(false);
    }
    let newBalance = cardAccount.amount;

    if (transaction.type === 'income') {
      newBalance += transaction.amount;
    } else {
      newBalance -= transaction.amount;
    }
    newBalance = Number(newBalance.toFixed(2));

    const updatedCard: Card = {
      ...card,
      accounts: card.accounts.map((account) => {
        if (account.currency === transaction.currency) {
          return { ...account, amount: newBalance };
        }

        return account;
      }),
    };

    return this.cardsApi.update(updatedCard).pipe(
      map((savedCard) => {
        this.cardsService.updateCard(savedCard);
        this.add(transaction);
        return true;
      }),
      catchError(() => {
        alert('Could not save the transaction. Please try again.');
        return of(false);
      }),
    );
  }
}
