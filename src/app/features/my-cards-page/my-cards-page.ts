import { Component, computed, inject, input, signal } from '@angular/core';
import { Card } from '../../data';
import { CardBox } from '../cards/card-box/card-box';
import { CardAccountBox } from '../cards/card-account-box/card-account-box';
import { CardAdd } from '../cards/card-add/card-add';
import { CardDemo } from '../cards/card-demo/card-demo';
import { Cards } from '../cards/cards';
import { Router } from '@angular/router';
import { CardsApiService } from '../cards/cards-api.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

@Component({
  imports: [CardBox, CardAccountBox, CardAdd, CardDemo],
  selector: 'app-my-cards-page',
  styleUrl: './my-cards-page.scss',
  templateUrl: './my-cards-page.html',
})
export class MyCardsPage {
  protected readonly cards = inject(Cards).cards;
  protected showCardForm = signal(false);
  protected readonly loading = signal(true);
protected readonly loadError = signal<string | null>(null);

  readonly id = input<string>();
  private readonly router = inject(Router);

  protected selectedCard = computed(() => {
    const id = this.id();

    if (id === undefined) {
      return this.cards()[0];
    }

    return this.cards().find((card) => String(card.id) === id);
  });
  protected openCard(id: number) {
    void this.router.navigate(['/my-cards', id]);
  }
  private readonly cardsService = inject(Cards);
    private readonly cardsApi = inject(CardsApiService);

constructor() {
  this.cardsService.initialLoad$
    .pipe(
      takeUntilDestroyed(),
      finalize(() => this.loading.set(false)),
    )
    .subscribe({
      error: () => this.loadError.set('Could not load cards.'),
    });
}
protected readonly renaming = signal(false);
protected readonly renameError = signal<string | null>(null);

protected renameSelectedCard(value: string): void {
  const card = this.selectedCard();
  const name = value.trim();

  if (!card || !name || name === card.name || this.renaming()) {
    return;
  }

  this.renameError.set(null);
  this.renaming.set(true);

  this.cardsApi.rename(card.id, name)
    .pipe(finalize(() => this.renaming.set(false)))
    .subscribe({
      next: (savedName) => {
        const currentCard = this.cards().find((item) => item.id === card.id);
        if (currentCard) {
          this.cardsService.updateCard({ ...currentCard, name: savedName });
        }
      },
      error: () => this.renameError.set('Could not rename the card.'),
    });
}

protected readonly deleting = signal(false);
protected readonly deleteError = signal<string | null>(null);

protected removeSelectedCard(): void {
  const card = this.selectedCard();

  if (!card || this.loading() || this.loadError() || this.deleting()) {
    return;
  }

  this.deleteError.set(null);
  this.deleting.set(true);

  this.cardsApi.delete(card.id)
    .pipe(finalize(() => this.deleting.set(false)))
    .subscribe({
      next: () => {
        this.cardsService.removeCard(card.id);

        if (this.id() === String(card.id)) {
          void this.router.navigate(['/my-cards'], { replaceUrl: true });
        }
      },
      error: () => this.deleteError.set('Could not delete the card.'),
    });
}}
