import { checkPassword } from '@/lib/strength';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const schema = z.object({
    password: z.string().min(1, 'Password is required'),
});

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        const parsed = schema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const result = checkPassword(parsed.data.password);
        return NextResponse.json(result);
    } catch (err) {
        console.error('[POST /api/password/check]', err);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
