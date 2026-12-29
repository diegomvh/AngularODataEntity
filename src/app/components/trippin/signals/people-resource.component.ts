import { Component, computed, inject, signal } from '@angular/core';
import { odataResource } from 'angular-odata';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PeopleService } from '../../../trip-pin';

const PAGE = 5;

/** The request depends on `search` and `page`: changing them cancels and fetches again. */
@Component({
  selector: 'trip-people-resource',
  standalone: true,
  imports: [ButtonModule, InputTextModule],
  template: `
    <div class="flex flex-wrap items-center gap-2 mb-3">
      <label for="signals-search">FirstName contains</label>
      <input id="signals-search" pInputText [value]="search()" (input)="find($event)" />
      <p-button size="small" label="Previous" (onClick)="page.set(page() - 1)" [disabled]="page() === 0" />
      <span>Page {{ page() + 1 }}</span>
      <p-button size="small" label="Next" (onClick)="page.set(page() + 1)" [disabled]="!hasNext()" />
      <p-button size="small" severity="secondary" label="Reload" (onClick)="people.reload()" />
    </div>
    <dl class="grid grid-cols-[auto_1fr] gap-x-4 text-sm mb-3">
      <dt>status()</dt><dd data-testid="res-status">{{ people.status() }}</dd>
      <dt>isLoading()</dt><dd>{{ people.isLoading() }}</dd>
      <!-- TripPin applies $top before $count, so this is the count of the page -->
      <dt>annots()?.count</dt><dd>{{ people.annots()?.count ?? '-' }}</dd>
    </dl>
    @if (people.error(); as error) {
      <p class="text-red-600 text-sm" role="alert">{{ error.message }}</p>
    }
    <ul class="text-sm" data-testid="res-list">
      @for (person of rows(); track person.UserName) {
        <li>{{ person.UserName }}: {{ person.FirstName }} {{ person.LastName }}</li>
      } @empty {
        <li>{{ people.isLoading() ? 'Loading...' : 'No results' }}</li>
      }
    </ul>
  `,
})
export class PeopleResourceComponent {
  private peopleService = inject(PeopleService);

  search = signal('');
  page = signal(0);

  people = odataResource(
    () => {
      const search = this.search().trim().toLowerCase();
      const page = this.page();
      return this.peopleService.entities().query((q) => {
        q.top(PAGE);
        q.skip(page * PAGE);
        if (search) q.filter({ 'tolower(FirstName)': { contains: search } });
      });
    },
    { withCount: true, defaultValue: [] },
  );

  /** `value()` throws when the request failed. */
  rows = computed(() => (this.people.hasValue() ? this.people.value() : []));
  hasNext = computed(() => this.rows().length === PAGE);

  find(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(0);
  }
}
