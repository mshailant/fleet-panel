import { Injectable } from '@nestjs/common';
import * as crypto     from 'crypto';

@Injectable()
export class CryptoService {
  private readonly key: Buffer;

  constructor() {
    this.key = Buffer.from(
      (process.env.ENC_KEY || '').padEnd(32, '0').slice(0, 32)
    );
  }

  encrypt(text: string): string {
    const iv = crypto.randomBytes(16);
    const c  = crypto.createCipheriv('aes-256-cbc', this.key, iv);
    return iv.toString('hex') + ':' +
      Buffer.concat([c.update(text, 'utf8'), c.final()]).toString('hex');
  }

  decrypt(enc: string): string {
    try {
      const [ivH, data] = enc.split(':');
      const d = crypto.createDecipheriv('aes-256-cbc', this.key, Buffer.from(ivH, 'hex'));
      return Buffer.concat([d.update(Buffer.from(data, 'hex')), d.final()]).toString('utf8');
    } catch { return ''; }
  }
}
