import { NextResponse } from 'next/server';
import { z } from 'zod';
import connectDB from '@/lib/db';
import Quiz from '@/lib/models/Quiz';
import QuizAttempt from '@/lib/models/QuizAttempt';
import { verifyToken } from '@/lib/jwt';
import { grade, practice } from '@/lib/quiz';
import mongoose from 'mongoose';

const submitSchema = z.object({
    answers: z
        .array(
            z.object({
                questionId: z.string().regex(/^(?:[a-f0-9]{24}|practice-[0-9]+)$/),
                selectedIndex: z.number().int().min(0),
            })
        )
        .min(1).max(20),
});

export const POST = async (req: Request) => {
    try {
        const body = await req.json().catch(() => null);

        const parsed = submitSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const { answers } = parsed.data;
        const local = answers.every(a => a.questionId.startsWith('practice-'));
        if (!local && answers.some(a => a.questionId.startsWith('practice-'))) {
            return NextResponse.json({ error: 'Mixed question sets' }, { status: 400 });
        }
        let userId: string | undefined;
        const authorization = req.headers.get('authorization');
        if (authorization) {
            try {
                if (!authorization.startsWith('Bearer ')) throw new Error();
                userId = verifyToken(authorization.slice(7)).userId;
                if (!mongoose.isObjectIdOrHexString(userId)) throw new Error();
            } catch {
                return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
            }
        }
        if (!local) await connectDB();
        const questions = local ? practice : await Quiz.find({
            _id: { $in: answers.map(a => a.questionId) },
        });
        const result = grade(answers, questions);
        if (!result) return NextResponse.json({ error: 'Invalid quiz answers' }, { status: 400 });
        if (userId && !local) {
            await QuizAttempt.create({ ...result, userId });
        }
        return NextResponse.json({ ...result, saved: Boolean(userId && !local) });
    } catch (err) {
        console.error('[POST /api/quiz/submit]', err);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
};
