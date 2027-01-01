import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Loader2, Mail, RotateCcw, Send, User, MessageSquare } from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { developerInfo } from '@/data/developer';
import { cn } from '@/lib/utils';
import { PaperFlight, type Letter, type Outcome } from './PaperFlight';

const MESSAGE_MAX = 1000;

const contactFormSchema = z.object({
  name: z.string().trim().min(2, { message: 'Please enter at least 2 characters' }).max(100),
  email: z.string().trim().email({ message: 'Please enter a valid email address' }).max(255),
  subject: z.string().trim().min(2, { message: 'Please add a short subject' }).max(200),
  message: z
    .string()
    .trim()
    .min(10, { message: 'Tell me a little more (at least 10 characters)' })
    .max(MESSAGE_MAX, { message: `Please keep it under ${MESSAGE_MAX} characters` }),
  // Honeypot: hidden from people, often filled in by bots
  website: z.string().max(0).optional(),
});

/** Reads the answer line by line; each line says how far the mail server is */
async function* readStates(response: Response): AsyncGenerator<string> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    rest += decoder.decode(value, { stream: !done });
    const lines = rest.split('\n');
    rest = done ? '' : lines.pop()!;
    for (const line of lines) {
      if (line.trim()) yield JSON.parse(line).state ?? 'sent';
    }
    if (done) return;
  }
}

type ContactFormValues = z.infer<typeof contactFormSchema>;

const inquiryTypes = [
  { label: 'Job opportunity', subject: 'Job opportunity' },
  { label: 'Freelance project', subject: 'Freelance project inquiry' },
  { label: 'Collaboration', subject: 'Collaboration idea' },
  { label: 'Just saying hi', subject: 'Hello!' },
];

type Status = 'idle' | 'sending' | 'success' | 'error';

/** After this long without an answer, something is wrong */
const PATIENCE_MS = 20000;
/** How often the server is asked to have its mail connection ready while somebody is typing */
const WARM_EVERY_MS = 40000;

const inputClass =
  'h-12 rounded-xl border-border/80 bg-background/60 pl-10 text-[15px] transition-colors placeholder:text-muted-foreground/50 hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-0 aria-[invalid=true]:border-destructive/70';

const fieldMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

/** What the visitor has typed so far, for a live preview elsewhere */
export type ContactDraft = { name: string; subject: string };
interface ContactFormProps {
  onDraft?: (draft: ContactDraft) => void;
  onSent?: () => void;
}

/**
 * Contact form posting to /api/contact (Vercel function, or the local backend via the Vite proxy).
 */
export function FuturisticContactForm({ onDraft, onSent }: ContactFormProps) {
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [activeType, setActiveType] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState('');
  const [flight, setFlight] = useState<{ letter: Letter; over: HTMLElement } | null>(null);
  const [outcome, setOutcome] = useState<Outcome>('pending');
  const formRef = useRef<HTMLFormElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const warmedAt = useRef(-WARM_EVERY_MS);
  const inAir = useRef(false);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', subject: '', message: '', website: '' },
  });

  const [name, subject] = form.watch(['name', 'subject']);
  const draftCallback = useRef(onDraft);
  draftCallback.current = onDraft;
  useEffect(() => draftCallback.current?.({ name, subject }), [name, subject]);

  const messageLength = form.watch('message')?.length ?? 0;

  const selectType = (type: (typeof inquiryTypes)[number]) => {
    const currentSubject = form.getValues('subject');
    const isPrefilled = !currentSubject || inquiryTypes.some((t) => t.subject === currentSubject);
    setActiveType(type.label);
    // Only replace the subject if the visitor hasn't typed their own
    if (isPrefilled) form.setValue('subject', type.subject, { shouldValidate: true });
  };

  // Connecting to the mail server takes longest, so that is done while the visitor is still writing
  const warmUp = () => {
    if (performance.now() - warmedAt.current < WARM_EVERY_MS) return;
    warmedAt.current = performance.now();
    fetch('/api/contact').catch(() => undefined);
  };

  const finish = (result: Outcome) => {
    if (result === 'failed') {
      setStatus('error');
      return;
    }
    setActiveType(null);
    form.reset({ name: '', email: '', subject: '', message: '', website: '' });
    onSent?.();
    setStatus('success');
    // The stamp is much shorter than the form, so on a phone it could end up above the screen
    window.setTimeout(() => {
      const panel = panelRef.current;
      if (panel && panel.getBoundingClientRect().top < 90) panel.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 320);
  };

  const onSubmit = async (data: ContactFormValues) => {
    if (status === 'sending') return;
    setStatus('sending');
    setErrorMessage('');
    setOutcome('pending');
    // The message takes off right away; it only lands once the server has it
    const flies = !window.matchMedia('(prefers-reduced-motion: reduce)').matches && formRef.current;
    inAir.current = !!flies;
    if (flies) {
      (document.activeElement as HTMLElement | null)?.blur();
      setFlight({ letter: { name: data.name, subject: data.subject, message: data.message }, over: formRef.current! });
    }

    let result: Outcome = 'failed';
    let states: AsyncGenerator<string> | null = null;
    const patience = new AbortController();
    const timer = window.setTimeout(() => patience.abort(), PATIENCE_MS);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: patience.signal,
      });
      if (response.ok) {
        // "accepted" is enough to land: the mail server has the message and is only looking through it
        states = readStates(response);
        const first = await states.next();
        if (first.value === 'failed') throw new Error('The mail server refused the message');
        result = 'sent';
        setSentTo(data.email);
        setSentAt(new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }));
      } else {
        const answer = await response.json().catch(() => ({}));
        setErrorMessage(answer.message || `Server error (${response.status}). Please try again later.`);
      }
    } catch {
      setErrorMessage(patience.signal.aborted ? 'The server took too long to answer, so your message may not have arrived.' : 'Network error. Please check your connection and try again.');
    }
    window.clearTimeout(timer);
    setOutcome(result);
    if (!flies) finish(result);

    // Rare, but the mail server can still turn the message down after looking through it: then the letter comes back
    if (result !== 'sent' || !states) return;
    try {
      for await (const state of states) {
        if (state !== 'failed') continue;
        setErrorMessage('The mail server turned your message down, so it did not arrive.');
        setOutcome('failed');
        if (inAir.current) return;
        // Unless the visitor is already writing the next one
        if (!form.formState.isDirty) form.reset(data);
        setStatus('error');
      }
    } catch {
      // The connection was cut after the message had been handed over
    }
  };

  // Ctrl/Cmd + Enter sends from anywhere in the form
  const handleKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      form.handleSubmit(onSubmit)();
    }
  };

  // The plane has landed: the mail box glows, and the stamp comes down
  const onLanded = () => {
    inAir.current = false;
    setFlight(null);
    const target = outcome === 'sent' && document.querySelector<HTMLElement>('[data-mail-target]');
    if (target) {
      target.classList.remove('mail-receive');
      void target.offsetWidth; // restart the animation if it ran before
      target.classList.add('mail-receive');
      window.setTimeout(() => target.classList.remove('mail-receive'), 1100);
    }
    finish(outcome);
  };

  const isSending = status === 'sending';

  return (
    <>
    {flight && <PaperFlight letter={flight.letter} over={flight.over} outcome={outcome} onDone={onLanded} />}
    <AnimatePresence mode="wait" initial={false}>
      {status === 'success' ? (
        <motion.div
          key="success"
          ref={panelRef}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center px-2 py-10 text-center"
          role="status"
          aria-live="polite"
        >
          <motion.div
            initial={{ scale: 2.6, rotate: 14, opacity: 0 }}
            animate={{ scale: 1, rotate: -11, opacity: 1 }}
            transition={{ duration: 0.26, delay: 0.12, ease: [0.5, 0, 0.9, 0.4] }}
            className="mb-7 grid size-36 place-items-center rounded-full border-4 border-primary p-1.5 text-primary"
          >
            <span className="flex size-full flex-col items-center justify-center rounded-full border-2 border-dashed border-primary">
              <span className="text-3xl font-extrabold leading-none [font-stretch:120%]">Sent</span>
              <span className="mt-1.5 text-xs font-bold tabular-nums">{sentAt}</span>
            </span>
          </motion.div>
          <h4 className="text-2xl font-bold tracking-tight">Message sent!</h4>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Thanks for reaching out. I'll get back to you at{' '}
            <span className="font-medium text-foreground">{sentTo}</span> within 24 hours.
          </p>
          <Button variant="outline" onClick={() => setStatus('idle')} className="mt-8 cursor-pointer rounded-xl">
            <RotateCcw className="mr-2 size-4" />
            Send another message
          </Button>
        </motion.div>
      ) : (
        <motion.div
          key="form"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Form {...form}>
            <form
              ref={formRef}
              onSubmit={form.handleSubmit(onSubmit)}
              onKeyDown={handleKeyDown}
              onFocus={warmUp}
              onInput={warmUp}
              aria-busy={isSending}
              // While the letter is in the air, the form it was written on steps back
              className={cn('relative space-y-5 transition-opacity duration-300', flight && 'pointer-events-none opacity-15')}
              noValidate
            >
              {/* Inquiry type */}
              <motion.div {...fieldMotion} transition={{ delay: 0.05 }} className="space-y-2.5">
                <p id="inquiry-label" className="text-sm font-medium">
                  What's this about?
                </p>
                <div role="radiogroup" aria-labelledby="inquiry-label" className="flex flex-wrap gap-2">
                  {inquiryTypes.map((type) => {
                    const active = activeType === type.label;
                    return (
                      <button
                        key={type.label}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => selectType(type)}
                        className={cn(
                          'relative cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                          active
                            ? 'border-primary text-primary-foreground'
                            : 'border-border/80 bg-background/40 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="inquiry-pill"
                            className="absolute inset-0 rounded-full bg-primary"
                            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                          />
                        )}
                        <span className="relative">{type.label}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>

              <div className="grid gap-5 sm:grid-cols-2">
                <motion.div {...fieldMotion} transition={{ delay: 0.1 }}>
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                          <FormControl>
                            <Input {...field} autoComplete="name" placeholder="Jane Doe" className={inputClass} />
                          </FormControl>
                        </div>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                </motion.div>

                <motion.div {...fieldMotion} transition={{ delay: 0.15 }}>
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                          <FormControl>
                            <Input
                              {...field}
                              type="email"
                              inputMode="email"
                              autoComplete="email"
                              placeholder="jane@company.com"
                              className={inputClass}
                            />
                          </FormControl>
                        </div>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                </motion.div>
              </div>

              <motion.div {...fieldMotion} transition={{ delay: 0.2 }}>
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <div className="relative">
                        <MessageSquare className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <FormControl>
                          <Input {...field} placeholder="What would you like to discuss?" className={inputClass} />
                        </FormControl>
                      </div>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div {...fieldMotion} transition={{ delay: 0.25 }}>
                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-baseline justify-between">
                        <FormLabel>Message</FormLabel>
                        <span
                          className={cn(
                            'font-mono text-[11px] tabular-nums transition-colors',
                            messageLength > MESSAGE_MAX
                              ? 'text-destructive'
                              : messageLength > MESSAGE_MAX * 0.9
                                ? 'text-amber-400'
                                : 'text-muted-foreground'
                          )}
                        >
                          {messageLength}/{MESSAGE_MAX}
                        </span>
                      </div>
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={6}
                          placeholder="Tell me about your project, role, or idea: goals, timeline, anything useful."
                          className={cn(inputClass, 'h-auto min-h-[150px] resize-y py-3 pl-4 leading-relaxed')}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </motion.div>

              {/* Honeypot: visually hidden and skipped by keyboard and screen readers */}
              <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                <label>
                  Website
                  <input type="text" tabIndex={-1} autoComplete="off" {...form.register('website')} />
                </label>
              </div>

              <AnimatePresence>
                {status === 'error' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                    role="alert"
                  >
                    <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm">
                      <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                      <div>
                        <p className="font-medium text-foreground">{errorMessage}</p>
                        <p className="mt-1 text-muted-foreground">
                          You can also email me directly at{' '}
                          <a href={`mailto:${developerInfo.email}`} className="text-primary underline-offset-2 hover:underline">
                            {developerInfo.email}
                          </a>
                          .
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.div {...fieldMotion} transition={{ delay: 0.3 }} className="space-y-3 pt-1">
                <Button
                  type="submit"
                  disabled={isSending}
                  className="group relative h-12 w-full cursor-pointer overflow-hidden rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-shadow hover:shadow-primary/40 disabled:opacity-80"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isSending ? (
                      <motion.span
                        key="sending"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="flex items-center"
                      >
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Sending…
                      </motion.span>
                    ) : (
                      <motion.span
                        key="send"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="flex items-center"
                      >
                        {status === 'error' ? 'Try again' : 'Send message'}
                        <Send className="ml-2 size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-1" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <span className="pointer-events-none absolute inset-0 -translate-x-full -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                </Button>
                <p className="hidden text-center text-[11px] text-muted-foreground sm:block">
                  Press <kbd className="rounded border border-border bg-secondary px-1 font-mono">Ctrl</kbd> +{' '}
                  <kbd className="rounded border border-border bg-secondary px-1 font-mono">Enter</kbd> to send · I reply
                  within 24 hours
                </p>
              </motion.div>
            </form>
          </Form>
        </motion.div>
      )}
    </AnimatePresence>
    <p className="sr-only" role="status">{isSending ? 'Sending your message' : ''}</p>
    </>
  );
}
