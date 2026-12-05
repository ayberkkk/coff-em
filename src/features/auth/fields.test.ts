import { describe, expect, it } from 'vitest';
import { passwordStrength, readResetToken, safeReturnPath, validateEmail, validateNewPassword } from './fields';

describe('auth form yardımcıları', () => {
  it('e-posta doğrulama', () => {
    expect(validateEmail('')).toMatch(/yaz/);
    expect(validateEmail('ali@')).toMatch(/Geçerli/);
    expect(validateEmail(' ali@ornek.com ')).toBeUndefined();
  });

  it('yeni şifre kuralları', () => {
    expect(validateNewPassword('')).toBeDefined();
    expect(validateNewPassword('1234567')).toMatch(/en az 8/);
    expect(validateNewPassword('x'.repeat(129))).toMatch(/en fazla/);
    expect(validateNewPassword('sabah-kahvesi')).toBeUndefined();
  });

  it('şifre gücü', () => {
    expect(passwordStrength('').level).toBe(0);
    expect(passwordStrength('kısa').level).toBe(1);
    expect(passwordStrength('password1').level).toBe(1);
    expect(passwordStrength('kahvecix').level).toBe(2);
    expect(passwordStrength('Sabah-Iki-Fincan-V60').level).toBe(4);
  });

  it('dönüş yolu yalnızca uygulama içi', () => {
    expect(safeReturnPath('/ben')).toBe('/ben');
    expect(safeReturnPath('/rehber/tarif/v60?x=1')).toBe('/rehber/tarif/v60?x=1');
    expect(safeReturnPath('//evil.com')).toBe('/');
    expect(safeReturnPath('https://evil.com')).toBe('/');
    expect(safeReturnPath('/giris')).toBe('/');
    expect(safeReturnPath(undefined)).toBe('/');
  });

  it('sıfırlama jetonu URL parçasından okunur', () => {
    const t = 'A'.repeat(43);
    expect(readResetToken(`#token=${t}`)).toBe(t);
    expect(readResetToken(`#x=1&token=${t}`)).toBe(t);
    expect(readResetToken('')).toBeUndefined();
    expect(readResetToken('#token=')).toBeUndefined();
    expect(readResetToken('#token=<script>')).toBeUndefined();
    expect(safeReturnPath('/sifre-yenile')).toBe('/');
  });
});
