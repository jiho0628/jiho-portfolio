import { NextRequest, NextResponse } from 'next/server';
import { WebClient } from '@slack/web-api';

const channel = '#portfolio';

// 同じ送信元からの連投を抑える（サーバーのインスタンスごとの簡易な制限）
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;
const hits = new Map<string, number[]>();

function limited(key: string, now: number): boolean {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_PER_WINDOW) {
        hits.set(key, recent);
        return true;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) hits.clear();
    return false;
}

const text = (v: unknown, max: number): string | null => {
    if (typeof v !== 'string') return null;
    const s = v.trim();
    return s.length > 0 && s.length <= max ? s : null;
};

// Slack の書式として解釈されないようにする
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function POST(req: NextRequest) {
    let body: Record<string, unknown>;
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ ok: false }, { status: 400 });
    }

    // 見えない入力欄が埋まっていたら自動投稿とみなし、成功を装って捨てる
    if (typeof body.website === 'string' && body.website.length > 0) {
        return NextResponse.json({ ok: true });
    }

    const name = text(body.name, 100);
    const email = text(body.email, 200);
    const comment = text(body.comment, 4000);
    if (!name || !email || !comment || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ ok: false }, { status: 400 });
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (limited(ip, Date.now())) {
        return NextResponse.json({ ok: false }, { status: 429 });
    }

    const token = process.env.SLACK_BOT_TOKEN;
    if (!token) {
        console.error('SLACK_BOT_TOKEN が設定されていません');
        return NextResponse.json({ ok: false }, { status: 500 });
    }

    const jstTime = new Date().toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
    const message = `*【ポートフォリオから新しいメッセージが届きました】*
*日時：* ${jstTime}
*氏名：* ${escape(name)}
*E-mail：* ${escape(email)}
*===================================*
*内容：*
${escape(comment)}`;

    try {
        await new WebClient(token).chat.postMessage({ channel, text: message });
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('Slack送信エラー:', error);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
