import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import Material from '@primeng/themes/material';

import { routes } from './app.routes';
import { ODataApiConfig, ODataIndexedDBCache, ODataInMemoryCache, ODataInStorageCache, provideODataClient } from 'angular-odata';
import { TripPinConfig } from './trip-pin';
import { NorthwindConfig } from './northwind';
import { provideHttpClient } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: Material,
      }
    }),
    provideODataClient({
      config: [
        // Populate From Metadata
        {
          name: "TripPinDynamic",
          serviceRootUrl: 'http://localhost:4200/trippin/',
          populateFromMetadata: true
        },
        {
          name: "MicrosoftGraph",
          serviceRootUrl: 'https://graph.microsoft.com/v1.0/',
          populateFromMetadata: true,
          options: {
            stringAsEnum: true,
            stripMetadata: 'minimal',
            accept: {
              metadata: 'minimal',
            },
            prefer: {
              return: 'representation'
            }
          }
        },
        // Northwind version 4
        Object.assign(NorthwindConfig, {
          cache: new ODataInMemoryCache({ maxAge: 60 }),
          options: {
            accept: {
              ieee754Compatible: true
            },
          }
        }),
        // TripPin
        Object.assign(TripPinConfig, {
          serviceRootUrl: 'http://localhost:4200/trippin/',
          cache: new ODataIndexedDBCache({ maxAge: 60, name: "TripPinCache", version: 1 }),
          default: true,
          options: {
            stringAsEnum: true,
            stripMetadata: 'minimal',
            accept: {
              metadata: 'minimal',
            },
            prefer: {
              return: 'representation'
            }
          }
        } as ODataApiConfig)
      ]
    })
  ]
};
