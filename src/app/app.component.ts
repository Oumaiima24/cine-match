import { Component, DestroyRef } from '@angular/core';
import { Router } from '@angular/router';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor(auth: AuthService, router: Router, destroyRef: DestroyRef) {
    const stopWatching = auth.watchDeactivation(async () => {
      try {
        await auth.logout();
      } finally {
        await router.navigate(['/login'], { queryParams: { compte: 'desactive' }, replaceUrl: true });
      }
    });
    destroyRef.onDestroy(stopWatching);
  }
}
