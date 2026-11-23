import {emailService} from './email.service';
import {noticeEmailTemplate} from '../templates/noticeEmail';
import {logger} from '../logging/logger';

/**
 * Emails to Pet Guardians about their verification and applications.
 * Sent in the background: the staff member's click returns right away even if the
 * mail server is slow, and a failed email (e.g. SMTP not set up) never blocks the
 * action; the guardian still sees the update in their dashboard.
 * TODO(RabbitMQ): publish to a queue instead, so emails survive a server restart.
 */
export const notifyService = {
  guardian(to: {email: string; firstName: string}, subject: string, heading: string, lines: string[]) {
    const tpl = noticeEmailTemplate({recipientName: to.firstName, subject, heading, lines});
    emailService
      .sendEmail({to: to.email, ...tpl})
      .catch(err => logger.warn({err, subject}, 'Notice email not sent'));
  }
};
