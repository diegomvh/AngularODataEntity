import { Component, signal } from '@angular/core';
import { Person, PersonModel } from '../../../trip-pin';
import { PeopleCollectionComponent } from './people-collection.component';
import { PeopleResourceComponent } from './people-resource.component';
import { PersonModelComponent } from './person-model.component';

/** Playground for the signals of models, collections and `odataResource`. */
@Component({
  selector: 'trip-signals',
  standalone: true,
  imports: [PeopleCollectionComponent, PersonModelComponent, PeopleResourceComponent],
  template: `
    <div class="grid gap-8 lg:grid-cols-2">
      <section>
        <h2 class="text-xl font-semibold mb-2">ODataCollection</h2>
        <trip-people-collection [(selected)]="selected"></trip-people-collection>
      </section>
      <section>
        <h2 class="text-xl font-semibold mb-2">ODataModel</h2>
        @if (selected(); as person) {
          <trip-person-model [person]="person"></trip-person-model>
        } @else {
          <p>Select a person from the collection.</p>
        }
      </section>
    </div>
    <section class="mt-8">
      <h2 class="text-xl font-semibold mb-2">odataResource</h2>
      <trip-people-resource></trip-people-resource>
    </section>
  `,
})
export class SignalsComponent {
  selected = signal<PersonModel<Person> | null>(null);
}
