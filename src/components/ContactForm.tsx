'use client';

import { useState } from 'react';

type Labels = {
    name: string;
    email: string;
    message: string;
    send: string;
    sending: string;
    success: string;
    error: string;
    invalid: string;
};

type Status = 'idle' | 'sending' | 'success' | 'error' | 'invalid';

export default function ContactForm({ labels }: { labels: Labels }) {
    const [status, setStatus] = useState<Status>('idle');

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        setStatus('sending');
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: data.get('name'),
                    email: data.get('email'),
                    comment: data.get('comment'),
                    website: data.get('website'),
                }),
            });
            if (res.ok) {
                form.reset();
                setStatus('success');
            } else {
                setStatus(res.status === 400 ? 'invalid' : 'error');
            }
        } catch {
            setStatus('error');
        }
    };

    const note =
        status === 'success' ? labels.success
        : status === 'error' ? labels.error
        : status === 'invalid' ? labels.invalid
        : '';

    return (
        <form className="form" onSubmit={onSubmit}>
            <label className="field">
                <span>{labels.name}</span>
                <input type="text" name="name" autoComplete="name" maxLength={100} required />
            </label>
            <label className="field">
                <span>{labels.email}</span>
                <input type="email" name="email" autoComplete="email" maxLength={200} required />
            </label>
            <label className="field field-wide">
                <span>{labels.message}</span>
                <textarea name="comment" rows={5} maxLength={4000} required />
            </label>
            {/* 自動投稿よけ。人には見えない */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
            <div className="form-end">
                <button type="submit" className="pill" disabled={status === 'sending'}>
                    {status === 'sending' ? labels.sending : labels.send}
                </button>
                <p className="form-note" role="status" data-status={status}>
                    {note}
                </p>
            </div>
        </form>
    );
}
