import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth-service';
import { LoginPage } from './login-page';
import { fakeAuthService } from './testing';
import { AUTH_TEXTS } from './texts';

async function render() {
  const auth = fakeAuthService(null);
  TestBed.configureTestingModule({
    imports: [LoginPage],
    providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
  });
  const fixture = TestBed.createComponent(LoginPage);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;

  const type = (selector: string, value: string) => {
    const input = element.querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error(`Falta ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const submit = async () => {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };
  return { auth, element, type, submit };
}

describe('LoginPage', () => {
  it('pide usuario y contraseña antes de llamar al servidor', async () => {
    const { auth, element, submit } = await render();

    await submit();

    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      AUTH_TEXTS.errors['missing-fields'],
    );
    expect(auth.signIn).not.toHaveBeenCalled();
  });

  it('muestra el error del servidor y no entra', async () => {
    const { auth, element, type, submit } = await render();
    auth.signIn.mockResolvedValue('invalid-credentials');

    type('#usuario', 'principal');
    type('#clave', 'mala');
    await submit();

    expect(auth.signIn).toHaveBeenCalledWith('principal', 'mala');
    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      AUTH_TEXTS.errors['invalid-credentials'],
    );
  });

  it('un doble toque en Ingresar envía una sola vez', async () => {
    const { auth, type, element } = await render();
    let finish: (value: string) => void = () => undefined;
    auth.signIn.mockReturnValue(new Promise((resolve) => (finish = resolve)));

    type('#usuario', 'principal');
    type('#clave', 'clave-segura');
    const form = element.querySelector('form');
    form?.dispatchEvent(new Event('submit'));
    form?.dispatchEvent(new Event('submit'));
    finish('invalid-credentials');

    expect(auth.signIn).toHaveBeenCalledTimes(1);
  });
});
