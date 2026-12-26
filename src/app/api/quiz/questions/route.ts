import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Quiz from '@/lib/models/Quiz';

import { practiceSet, SEED_QUESTIONS } from '@/lib/quiz';

async function seedQuizIfEmpty() {
    const count = await Quiz.countDocuments();
    if (count === 0) {
        await Quiz.insertMany(SEED_QUESTIONS);
    }
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category') || '';
    const parsed = Number(searchParams.get('limit') || 10);
    const limit = Number.isInteger(parsed) ? Math.min(20, Math.max(1, parsed)) : 10;
    try {
        if (!process.env.MONGODB_URI) throw new Error('Practice mode');
        await connectDB();
        await seedQuizIfEmpty();
        const filter: Record<string, string> = {};
        if (category) filter.category = category;

        // Get random questions (exclude correctIndex from response)
        const questions = await Quiz.aggregate([
            { $match: filter },
            { $sample: { size: limit } },
            { $project: { correctIndex: 0, explanation: 0, __v: 0 } },
        ]);

        const categories = await Quiz.distinct('category');

        return NextResponse.json({
            questions,
            total: questions.length,
            availableCategories: categories,
        });
    } catch {
        const questions = practiceSet(category, limit);
        return NextResponse.json({ questions, total: questions.length, practice: true,
            availableCategories: Array.from(new Set(SEED_QUESTIONS.map(q => q.category))) });
    }
}
