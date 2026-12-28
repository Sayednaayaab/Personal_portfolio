import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Linkedin, Mail, MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JetIcon } from '@/components/ui/JetIcon';
import { useToast } from '@/hooks/use-toast';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { developerInfo } from '@/data/developer';
import { FuturisticContactForm, type ContactDraft } from '@/components/forms/FuturisticContactForm';

const EASE = [0.16, 1, 0.3, 1] as const;
const EMPTY: ContactDraft = { name: '', subject: '' };

/** Contact as a boarding pass: the form is the ticket, and its stub fills in as the visitor types */
export function ContactSection() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState(EMPTY);
  const [sent, setSent] = useState(false);

  const copyEmail = () => {
    navigator.clipboard.writeText(developerInfo.email);
    setCopied(true);
    toast({ title: 'Email copied to clipboard!', description: developerInfo.email });
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section id="contact" className="signal section-padding relative overflow-hidden">
      <div className="container-custom">
        <SectionHeading title="Let's work together">Hiring, or have something that needs building? Write to me and I will reply within 24 hours.</SectionHeading>

        <motion.div
          initial={{ y: 120, rotate: -2.5 }}
          whileInView={{ y: 0, rotate: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 1.2, ease: EASE }}
          className="grid will-change-transform lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]"
        >
          <div className="rounded-3xl bg-card/95 p-6 shadow-[0_30px_60px_-10px_rgba(50,16,4,0.4)] md:p-9">
            <h3 className="mb-6 text-2xl md:text-3xl">Send a message</h3>
            <FuturisticContactForm
              onDraft={(d) => {
                // The form empties itself after sending, but the stub keeps what it says
                if (sent && !d.name && !d.subject) return;
                setDraft(d);
                if (d.name || d.subject) setSent(false);
              }}
              onSent={() => setSent(true)}
            />
          </div>

          {/* The stub: torn off once the message is on its way */}
          <motion.div
            animate={sent ? { x: 14, y: 16, rotate: 3.5 } : { x: 0, y: 0, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 140, damping: 11 }}
            className="relative flex origin-bottom-left flex-col gap-7 rounded-3xl bg-card/95 p-6 shadow-[0_30px_60px_-10px_rgba(50,16,4,0.4)] before:absolute before:inset-x-6 before:top-0 before:border-t-4 before:border-dotted before:border-border md:p-9 lg:before:inset-x-auto lg:before:inset-y-6 lg:before:left-0 lg:before:border-l-4 lg:before:border-t-0"
          >
            <div className="flex items-center gap-4">
              <span className="text-2xl font-extrabold [font-stretch:120%]">You</span>
              <span className="relative h-10 flex-1 overflow-hidden">
                <span className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-border" />
                <span className="stub-jet absolute inset-0">
                  <JetIcon className="size-10 text-primary" />
                </span>
              </span>
              <span className="text-2xl font-extrabold [font-stretch:120%]">Sayed</span>
            </div>
            <dl className="space-y-4">
              {[
                ['Passenger', draft.name, 'Your name'],
                ['Flying for', draft.subject, 'Your subject'],
                ['Reply lands', 'Within 24 hours', ''],
              ].map(([label, value, empty]) => (
                <div key={label}>
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className={`truncate text-2xl font-extrabold ${value ? 'text-primary' : 'text-muted-foreground/45'}`}>{value || empty}</dd>
                </div>
              ))}
            </dl>

            <ul className="mt-auto space-y-3 border-t border-border pt-6">
              {[
                { icon: Mail, value: developerInfo.email, href: `mailto:${developerInfo.email}`, mail: true },
                { icon: Phone, value: developerInfo.phone, href: `tel:${developerInfo.phone.replace(/\s/g, '')}` },
                { icon: MapPin, value: developerInfo.location },
              ].map((item) => (
                <li key={item.value} className="flex items-center gap-3">
                  {/* The form's "message sent" animation flies into the mail box */}
                  <span data-mail-target={item.mail ? '' : undefined} className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                    <item.icon className="size-4" />
                  </span>
                  {item.href ? (
                    <a href={item.href} className="min-w-0 break-words font-semibold hover:text-primary">{item.value}</a>
                  ) : (
                    <span className="font-semibold">{item.value}</span>
                  )}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              <Button onClick={copyEmail} variant="outline" className="h-11 flex-1 cursor-pointer rounded-full font-semibold">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? 'Copied' : 'Copy email'}
              </Button>
              <Button asChild variant="outline" className="h-11 flex-1 rounded-full font-semibold">
                <a href={developerInfo.socialLinks.linkedin} target="_blank" rel="noopener noreferrer">
                  <Linkedin className="size-4" /> LinkedIn
                </a>
              </Button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
