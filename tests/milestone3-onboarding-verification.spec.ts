import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const VALID_SAMPLE_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n', 'utf8');

test.describe('Milestone 3: Astrologer Onboarding (WF09), Private KYC (BR01) & Admin Verification (WF17)', () => {
  test('1. Enforces WF09 validation, private storage outside public/, BR01 non-enumeration & BR02 public visibility', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    expect((await anonCtx.get('/api/v2/astrologers/application')).status()).toBe(401);
    expect((await anonCtx.get('/api/v2/admin/verification')).status()).toBe(401);

    // Applicant signs in via OTP
    const applicantCtx = await playwright.request.newContext();
    const otpApp = await applicantCtx.post('/api/v2/auth/otp/request', {
      data: { phone: '9876511100' },
    });
    const codeApp = (await otpApp.json()).devPreviewCode ?? '123456';
    await applicantCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876511100', otp: codeApp, displayName: 'Acharya Raghuveer' },
    });

    // Applicant cannot access Admin Verification Queue (403)
    expect((await applicantCtx.get('/api/v2/admin/verification')).status()).toBe(403);

    // Save WF09 draft profile
    const draftRes = await applicantCtx.put('/api/v2/astrologers/application', {
      data: {
        fullName: 'Pandit Raghuveer Shastri',
        displayName: 'Acharya Raghuveer',
        email: 'private.shastri@example.com',
        city: 'Varanasi',
        state: 'Uttar Pradesh',
        languages: ['Hindi', 'Sanskrit'],
        expertise: ['Kundali', 'Muhurat'],
        yearsExperience: 12,
        qualifications: 'Jyotish Acharya, Kashi Vidyapeeth',
        biography: 'Traditional Kashi Parashari astrologer.',
        pricePerSession: 751,
        durationMinutes: 30,
      },
    });
    expect(draftRes.status()).toBe(200);
    const consultantId = (await draftRes.json()).application.id;

    // Submit BEFORE uploading government ID fails cleanly
    const submitEarly = await applicantCtx.post('/api/v2/astrologers/application/submit');
    expect(submitEarly.status()).toBe(400);

    // Spoofed MIME file rejected
    const spoofedUpload = await applicantCtx.post('/api/v2/astrologers/application/documents', {
      multipart: {
        docType: 'PAN',
        file: {
          name: 'evil.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('not-actually-pdf'),
        },
      },
    });
    expect(spoofedUpload.status()).toBe(400);

    // Valid PDF PAN document upload succeeds privately
    const validUpload = await applicantCtx.post('/api/v2/astrologers/application/documents', {
      multipart: {
        docType: 'PAN',
        file: {
          name: 'pan-card.pdf',
          mimeType: 'application/pdf',
          buffer: VALID_SAMPLE_PDF,
        },
      },
    });
    expect(validUpload.status()).toBe(201);
    const docJson = (await validUpload.json()).document;
    expect(docJson.downloadUrl).toBe(`/api/v2/documents/${docJson.id}`);

    // Verify zero KYC files were written inside public/
    const publicKycPath = path.join(process.cwd(), 'public', 'kyc');
    expect(fs.existsSync(publicKycPath)).toBe(false);

    // Unauthenticated & unrelated Seeker cannot download private document (BR01)
    expect((await anonCtx.get(docJson.downloadUrl)).status()).toBe(401);

    const seekerCtx = await playwright.request.newContext();
    const otpSeeker = await seekerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876522200' } });
    const codeSeeker = (await otpSeeker.json()).devPreviewCode ?? '123456';
    await seekerCtx.post('/api/v2/auth/otp/verify', { data: { phone: '9876522200', otp: codeSeeker } });

    const stealDoc = await seekerCtx.get(docJson.downloadUrl);
    const missingDoc = await seekerCtx.get('/api/v2/documents/nonexistent-doc-id');
    expect(stealDoc.status()).toBe(403);
    expect(missingDoc.status()).toBe(403);
    expect(await stealDoc.json()).toEqual(await missingDoc.json());

    // Owner can read own uploaded PDF
    const ownerDocRes = await applicantCtx.get(docJson.downloadUrl);
    expect(ownerDocRes.status()).toBe(200);
    expect(ownerDocRes.headers()['cache-control']).toContain('no-store');
    expect(await ownerDocRes.body()).toEqual(VALID_SAMPLE_PDF);

    // Submit application -> SUBMITTED
    const submitOk = await applicantCtx.post('/api/v2/astrologers/application/submit');
    expect(submitOk.status()).toBe(200);
    expect((await submitOk.json()).application.verificationStatus).toBe('SUBMITTED');

    // Public directory MUST NOT list unapproved applicants (BR02)
    const publicBefore = await (await anonCtx.get('/api/v2/astrologers')).json();
    expect(publicBefore.astrologers.some((a: any) => a.id === consultantId)).toBe(false);

    // Admin signs in via bootstrap admin phone (server-side CT_BOOTSTRAP_ADMIN_PHONES)
    const adminCtx = await playwright.request.newContext();
    const otpAdmin = await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900001' } });
    const codeAdmin = (await otpAdmin.json()).devPreviewCode ?? '123456';
    const verifyAdmin = await adminCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999900001', otp: codeAdmin },
    });
    expect((await verifyAdmin.json()).session.roles).toContain('ADMIN');

    // Admin can list & inspect the applicant's private document
    const queueRes = await adminCtx.get('/api/v2/admin/verification?status=SUBMITTED');
    expect(queueRes.status()).toBe(200);
    const queueJson = await queueRes.json();
    expect(queueJson.applications.some((a: any) => a.consultant.id === consultantId)).toBe(true);

    const adminDocRes = await adminCtx.get(docJson.downloadUrl);
    expect(adminDocRes.status()).toBe(200);

    // Reject without reason fails (400)
    const missingReason = await adminCtx.post(`/api/v2/admin/verification/${consultantId}/transition`, {
      data: { targetStatus: 'REJECTED', reason: '' },
    });
    expect(missingReason.status()).toBe(400);

    // Transition SUBMITTED -> UNDER_REVIEW -> APPROVED
    const underReview = await adminCtx.post(`/api/v2/admin/verification/${consultantId}/transition`, {
      data: { targetStatus: 'UNDER_REVIEW', reason: 'Inspecting credentials' },
    });
    expect(underReview.status()).toBe(200);

    const approve = await adminCtx.post(`/api/v2/admin/verification/${consultantId}/transition`, {
      data: { targetStatus: 'APPROVED', reason: 'PAN and Jyotish Acharya verified' },
    });
    expect(approve.status()).toBe(200);
    expect((await approve.json()).consultant.isVerified).toBe(true);

    // Applicant session now reflects ASTROLOGER role granted by DB/memory
    const appSession = await (await applicantCtx.get('/api/v2/auth/session')).json();
    expect(appSession.session.roles).toContain('ASTROLOGER');

    // Public directory NOW lists the approved practitioner without leaking PII/documents
    const publicAfter = await (await anonCtx.get('/api/v2/astrologers')).json();
    const listed = publicAfter.astrologers.find((a: any) => a.id === consultantId);
    expect(listed).toBeDefined();
    expect(listed.displayName).toBe('Acharya Raghuveer');
    expect(listed.phone).toBeUndefined();
    expect(listed.email).toBeUndefined();
    expect(listed.documents).toBeUndefined();

    // Admin suspends practitioner -> immediately removed from public directory
    const suspend = await adminCtx.post(`/api/v2/admin/verification/${consultantId}/transition`, {
      data: { targetStatus: 'SUSPENDED', reason: 'Temporary audit pause' },
    });
    expect(suspend.status()).toBe(200);
    const publicSuspended = await (await anonCtx.get('/api/v2/astrologers')).json();
    expect(publicSuspended.astrologers.some((a: any) => a.id === consultantId)).toBe(false);

    await anonCtx.dispose();
    await applicantCtx.dispose();
    await seekerCtx.dispose();
    await adminCtx.dispose();
  });

  test('2. Browser journey: /astrologer/apply multi-step KYC submission and /admin/verification RBAC guard', async ({
    page,
  }) => {
    // Sign in as Seeker
    await page.goto('/login');
    await page.getByLabel(/Mobile Number/i).fill('9876533300');
    await page.getByRole('button', { name: /Send 6-Digit OTP/i }).click();
    await page.getByLabel(/6-Digit OTP/i).fill('123456');
    await page.getByRole('button', { name: /Verify & Continue/i }).click();
    await expect(page).toHaveURL(/\/profiles/);

    // Verify /admin/verification shows Forbidden for Seeker
    await page.goto('/admin/verification');
    await expect(page.getByText(/Forbidden \(403\)/i)).toBeVisible();

    // Complete WF09 multi-step onboarding in UI
    await page.goto('/astrologer/apply');
    await expect(
      page.getByRole('heading', { name: /Astrologer Onboarding & KYC Verification/i })
    ).toBeVisible();

    await page.getByLabel(/Legal Full Name/i).fill('Pandit Mahendra Joshi');
    await page.getByLabel(/Public Display Name/i).fill('Acharya Mahendra');
    await page.getByRole('button', { name: /Next Step/i }).click();

    await page.getByLabel(/Qualifications/i).fill('Kashi Vidwat Parishad Certificate');
    await page.getByRole('button', { name: /Next Step/i }).click();

    // Step 3: upload private PDF document via ChitiFileUpload input
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'aadhaar-masked.pdf',
      mimeType: 'application/pdf',
      buffer: VALID_SAMPLE_PDF,
    });
    await page.getByRole('button', { name: /Upload Private Document/i }).click();
    await expect(page.getByText(/aadhaar-masked\.pdf/i)).toBeVisible();
    await page.getByRole('button', { name: /Next Step/i }).click();

    // Step 4: attest & submit
    await page.getByLabel(/I certify that all uploaded KYC documents/i).check();
    await page.getByRole('button', { name: /Submit for Verification/i }).click();
    await expect(page.getByText('Status: SUBMITTED')).toBeVisible();
  });
});
