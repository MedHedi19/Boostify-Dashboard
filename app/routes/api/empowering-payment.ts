/**
 * API Route: /api/empowering-payment
 *
 * GET  ?userId=<id>                  → returns { empoweringPaid, empoweringPaidAt, empoweringPaidNote }
 * POST body: { userId, paid?, note? } → sets / toggles Empowering Challenge payment status, returns updated doc
 *
 * Used by the Admin Dashboard (User Reports detail page).
 */
import connectDB from '../../lib/db.server';
import User from '../../models/User.server';

// ── GET: read Empowering Challenge payment status ─────────────────────────
export async function loader({ request }: { request: Request }) {
  await connectDB();
  const url = new URL(request.url);
  const userId = url.searchParams.get('userId');

  if (!userId) {
    return Response.json({ error: 'userId required' }, { status: 400 });
  }

  try {
    const user = await User.findById(userId)
      .select('empoweringPaid empoweringPaidAt empoweringPaidNote firstName lastName email')
      .lean();
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    return Response.json({
      empoweringPaid: (user as any).empoweringPaid ?? false,
      empoweringPaidAt: (user as any).empoweringPaidAt ?? null,
      empoweringPaidNote: (user as any).empoweringPaidNote ?? null,
    });
  } catch (e: any) {
    console.error('empowering-payment GET error', e);
    return Response.json({ error: e.message || 'Server error' }, { status: 500 });
  }
}

// ── POST: set / toggle Empowering Challenge payment status ────────────────
export async function action({ request }: { request: Request }) {
  await connectDB();

  try {
    const body = await request.json();
    const { userId, paid, note } = body ?? {};

    if (!userId) {
      return Response.json({ error: 'userId required' }, { status: 400 });
    }

    const user = await User.findById(userId);
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    const newPaid = typeof paid === 'boolean' ? paid : !(user as any).empoweringPaid;
    const paidAt = newPaid ? new Date() : null;

    await User.updateOne(
      { _id: user._id },
      {
        empoweringPaid: newPaid,
        empoweringPaidAt: paidAt,
        ...(note !== undefined && { empoweringPaidNote: note }),
      }
    );

    return Response.json({
      success: true,
      empoweringPaid: newPaid,
      empoweringPaidAt: paidAt ? paidAt.toISOString() : null,
      message: newPaid ? 'Empowering Challenge payment confirmed ✅' : 'Empowering Challenge payment removed ❌',
    });
  } catch (e: any) {
    console.error('empowering-payment POST error', e);
    return Response.json({ error: e.message || 'Server error' }, { status: 500 });
  }
}
