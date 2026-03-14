import * as fs from 'fs';
import * as nodemailer from 'nodemailer';
import { MailConfig, SendOptions } from './types';

export class MailSend {
  private transporter: nodemailer.Transporter;

  constructor(config: MailConfig['smtp']) {
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.tls,
      auth: {
        user: config.user,
        pass: config.password,
      },
      connectionTimeout: 30000,
    });
  }

  async send(options: SendOptions): Promise<void> {
    let body = options.body;

    if (options.attachments && options.attachments.length > 0) {
      const validAttachments = options.attachments.filter((f) => fs.existsSync(f));
      if (validAttachments.length !== options.attachments.length) {
        console.warn('[Send] Some attachment files not found');
      }

      const mailOptions: nodemailer.SendMailOptions = {
        from: options.from,
        to: options.to,
        cc: options.cc,
        bcc: options.bcc,
        subject: options.subject,
        text: body,
        attachments: validAttachments.map((filePath) => ({
          path: filePath,
        })),
      };

      await this.transporter.sendMail(mailOptions);
    } else {
      const mailOptions: nodemailer.SendMailOptions = {
        from: options.from,
        to: options.to,
        cc: options.cc,
        bcc: options.bcc,
        subject: options.subject,
        text: body,
      };

      await this.transporter.sendMail(mailOptions);
    }

    console.log(`[Send] Email sent to ${options.to}`);
  }

  async verify(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('[Send] SMTP connection verified');
      return true;
    } catch (error) {
      console.error('[Send] SMTP verification failed:', error);
      return false;
    }
  }
}
