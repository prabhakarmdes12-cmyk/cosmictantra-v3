'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiCheckbox,
  ChitiInput,
  ChitiSkeleton,
  ChitiStatCard,
  ChitiTabs,
  ChitiTextarea,
} from '@chiti/ui';

const STATE_BADGE_VARIANT: Record<string, 'info' | 'warning' | 'success' | 'error'> = {
  WAITING: 'info',
  CONNECTING: 'info',
  ACTIVE: 'success',
  INTERRUPTED: 'warning',
  RECONNECTING: 'warning',
  COMPLETED: 'success',
  FAILED: 'error',
};

export default function ConsultationSessionRoomPage() {
  const params = useParams<{ bookingId: string }>();
  const bookingId = params.bookingId;

  const [loading, setLoading] = useState(true);
  const [denyInfo, setDenyInfo] = useState<{ status: number; code: string; error: string } | null>(
    null
  );
  const [workspace, setWorkspace] = useState<any>(null);

  const [chatInput, setChatInput] = useState('');
  const [privateNotes, setPrivateNotes] = useState('');
  const [delivSummary, setDelivSummary] = useState('');
  const [delivRecs, setDelivRecs] = useState('');
  const [delivRemedies, setDelivRemedies] = useState('');

  // Seeker Kashi handover consent form
  const [handoverExcerpt, setHandoverExcerpt] = useState('');
  const [shareConcern, setShareConcern] = useState(true);
  const [shareSnapshot, setShareSnapshot] = useState(true);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // WebRTC media state
  const [mediaStatus, setMediaStatus] = useState<string>('Idle');
  const [micMuted, setMicMuted] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const loadWorkspace = useCallback(
    async (connect = true) => {
      setError(null);
      try {
        const res = await fetch(
          `/api/v2/sessions/${bookingId}${connect ? '?connect=true' : ''}`,
          { cache: 'no-store' }
        );
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok) {
          setDenyInfo({
            status: res.status,
            code: json?.code || 'ACCESS_DENIED',
            error: json?.error || 'Unable to enter consultation room.',
          });
          setWorkspace(null);
          return;
        }
        setDenyInfo(null);
        setWorkspace(json);

        if (typeof json.delivery?.privateNotes === 'string') {
          setPrivateNotes(json.delivery.privateNotes);
        }
        if (json.deliverable) {
          setDelivSummary(json.deliverable.summary || '');
          setDelivRecs(json.deliverable.recommendations || '');
          setDelivRemedies((json.deliverable.remedies ?? []).join(', '));
        }
        if (json.kashiHandover?.summaryExcerpt) {
          setHandoverExcerpt(json.kashiHandover.summaryExcerpt);
        }
      } catch {
        setError('Network error loading consultation workspace.');
      } finally {
        setLoading(false);
      }
    },
    [bookingId]
  );

  useEffect(() => {
    void loadWorkspace(true);
  }, [loadWorkspace]);

  // Periodic signaling heartbeat while room is non-terminal
  useEffect(() => {
    const state = workspace?.delivery?.state;
    if (!state || state === 'COMPLETED' || state === 'FAILED') return;
    const timer = setInterval(() => {
      void fetch(`/api/v2/sessions/${bookingId}/signal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'HEARTBEAT' }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(async (sig) => {
          if (!sig?.inbox) return;
          for (const msg of sig.inbox) {
            if (msg.type === 'CHAT_MESSAGE') {
              await loadWorkspace(false);
            } else if (peerRef.current && msg.type === 'SDP_OFFER' && msg.payload) {
              await peerRef.current.setRemoteDescription(new RTCSessionDescription(msg.payload));
              const ans = await peerRef.current.createAnswer();
              await peerRef.current.setLocalDescription(ans);
              await fetch(`/api/v2/sessions/${bookingId}/signal`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'SDP_ANSWER', payload: ans }),
              });
            } else if (peerRef.current && msg.type === 'SDP_ANSWER' && msg.payload) {
              await peerRef.current.setRemoteDescription(new RTCSessionDescription(msg.payload));
            } else if (peerRef.current && msg.type === 'ICE_CANDIDATE' && msg.payload?.candidate) {
              await peerRef.current.addIceCandidate(new RTCIceCandidate(msg.payload.candidate));
            }
          }
        })
        .catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [bookingId, loadWorkspace, workspace?.delivery?.state]);

  useEffect(() => {
    return () => {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      peerRef.current?.close();
    };
  }, []);

  const transitionState = async (targetState: string, reason?: string) => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/v2/sessions/${bookingId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetState, reason }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || `Could not change session state to ${targetState}.`);
        return;
      }
      setSuccess(`Session state updated to ${targetState}.`);
      await loadWorkspace(false);
    } catch {
      setError('Failed to transition session state.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartWebRtc = async () => {
    if (!workspace?.iceConfig || typeof RTCPeerConnection === 'undefined') {
      setMediaStatus('WebRTC unavailable in this browser; use Chat below.');
      return;
    }
    setError(null);
    try {
      await transitionState('CONNECTING');
      const wantVideo = workspace.booking.channel === 'VIDEO';
      let stream: MediaStream | null = null;
      if (navigator.mediaDevices?.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: wantVideo,
        });
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      }

      const pc = new RTCPeerConnection({ iceServers: workspace.iceConfig.iceServers });
      peerRef.current = pc;

      if (stream) {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream!));
      }

      pc.ontrack = (ev) => {
        if (remoteVideoRef.current && ev.streams[0]) {
          remoteVideoRef.current.srcObject = ev.streams[0];
        }
      };

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          void fetch(`/api/v2/sessions/${bookingId}/signal`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'ICE_CANDIDATE',
              payload: { candidate: ev.candidate.toJSON() },
            }),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        setMediaStatus(`WebRTC: ${pc.connectionState}`);
        if (pc.connectionState === 'connected') {
          void transitionState('ACTIVE');
        } else if (pc.connectionState === 'disconnected') {
          void transitionState('INTERRUPTED', 'WebRTC connection interrupted');
        } else if (pc.connectionState === 'failed') {
          void transitionState('INTERRUPTED', 'ICE failure — reconnect available');
        }
      };

      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: wantVideo,
      });
      await pc.setLocalDescription(offer);
      await fetch(`/api/v2/sessions/${bookingId}/signal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'SDP_OFFER', payload: offer }),
      });

      setMediaStatus('Signaling Offer Sent (Waiting for peer)');
    } catch {
      setMediaStatus('Media device unavailable — switched to Chat / Fallback state.');
    }
  };

  const handleToggleMute = () => {
    const audioTrack = localStreamRef.current?.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setMicMuted(!audioTrack.enabled);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v2/sessions/${bookingId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: chatInput }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not send message.');
        return;
      }
      setChatInput('');
      await loadWorkspace(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotes = async () => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/v2/sessions/${bookingId}/notes`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ privateNotes }),
    });
    const json = await res.json();
    if (!res.ok) setError(json.error || 'Failed to save private notes.');
    else setSuccess('Private practitioner notes saved (hidden from Seeker).');
    setBusy(false);
  };

  const handleSaveDeliverable = async (publish: boolean) => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/v2/sessions/${bookingId}/deliverable`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        summary: delivSummary,
        recommendations: delivRecs,
        remedies: delivRemedies
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        publish,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Failed to save deliverable.');
    } else {
      setSuccess(publish ? 'Deliverable published to Seeker!' : 'Deliverable saved as private draft.');
      await loadWorkspace(false);
    }
    setBusy(false);
  };

  const handleHandoverConsent = async (action: 'GRANT' | 'REVOKE') => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    const scopes = [
      ...(shareConcern ? ['CONCERN_SUMMARY'] : []),
      ...(shareSnapshot ? ['BIRTH_SNAPSHOT'] : []),
    ];
    const res = await fetch(`/api/v2/sessions/${bookingId}/handover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        allowedScopes: scopes,
        summaryExcerpt: handoverExcerpt,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Could not update Kashi handover consent.');
    } else {
      setSuccess(
        action === 'GRANT'
          ? 'Kashi handover consent shared with your astrologer.'
          : 'Kashi handover consent revoked.'
      );
      await loadWorkspace(false);
    }
    setBusy(false);
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={340} />;

  if (denyInfo) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert
          variant={denyInfo.status === 402 ? 'warning' : 'error'}
          title={`Consultation Access Blocked (${denyInfo.status})`}
          description={denyInfo.error}
        />
        <div className="flex gap-3">
          {denyInfo.status === 401 ? (
            <Link href="/login">
              <ChitiButton variant="primary">Sign in with OTP</ChitiButton>
            </Link>
          ) : (
            <Link href="/bookings">
              <ChitiButton variant="secondary">Back to Bookings</ChitiButton>
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (!workspace) return null;

  const { actorKind, booking, delivery, messages, deliverable, kashiHandover, iceConfig, roomSnapshot } =
    workspace;
  const state = delivery.state as string;
  const isTerminal = state === 'COMPLETED' || state === 'FAILED';
  const isMediaChannel = booking.channel === 'VIDEO' || booking.channel === 'AUDIO';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Consultation Session Workspace ({actorKind})
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            {booking.practitionerDisplayName} ↔ {booking.customerName} · Channel: {booking.channel} · Room:{' '}
            {delivery.roomId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ChitiBadge variant={STATE_BADGE_VARIANT[state] ?? 'info'}>State: {state}</ChitiBadge>
          <ChitiBadge variant="default">Peers in room: {roomSnapshot?.participantCount ?? 0}/2</ChitiBadge>
        </div>
      </div>

      {error && <ChitiAlert variant="error" title="Session Error" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} onDismiss={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <ChitiStatCard label="Delivery State" value={state} />
        <ChitiStatCard label="Channel" value={booking.channel} helperText={`${booking.durationMinutes} min`} />
        <ChitiStatCard label="Reconnects" value={String(delivery.reconnectCount ?? 0)} />
        <ChitiStatCard
          label="Transport"
          value={iceConfig ? (iceConfig.turnConfigured ? 'TURN + STUN' : 'STUN / WebRTC') : 'Persistent Chat'}
        />
      </div>

      {/* Session Lifecycle Controls */}
      {!isTerminal && (
        <ChitiCard variant="outlined" padding="sm">
          <ChitiCard.Body>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {isMediaChannel && (state === 'WAITING' || state === 'INTERRUPTED' || state === 'RECONNECTING') && (
                  <ChitiButton variant="primary" size="sm" disabled={busy} onClick={handleStartWebRtc}>
                    {state === 'INTERRUPTED' ? 'Reconnect Media' : 'Start Media Call'}
                  </ChitiButton>
                )}
                {state === 'WAITING' && (
                  <ChitiButton variant="secondary" size="sm" disabled={busy} onClick={() => void transitionState('ACTIVE')}>
                    Activate Session
                  </ChitiButton>
                )}
                {state === 'ACTIVE' && (
                  <ChitiButton
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => void transitionState('INTERRUPTED', 'Network fluctuation')}
                  >
                    Mark Interrupted
                  </ChitiButton>
                )}
                {state === 'INTERRUPTED' && (
                  <ChitiButton variant="primary" size="sm" disabled={busy} onClick={() => void transitionState('RECONNECTING')}>
                    Reconnect Session
                  </ChitiButton>
                )}
                {state === 'RECONNECTING' && (
                  <ChitiButton variant="primary" size="sm" disabled={busy} onClick={() => void transitionState('ACTIVE')}>
                    Restore Active
                  </ChitiButton>
                )}
                {(state === 'CONNECTING' || state === 'INTERRUPTED' || state === 'RECONNECTING') && (
                  <ChitiButton
                    variant="destructive"
                    size="sm"
                    disabled={busy}
                    onClick={() => void transitionState('FAILED', 'Call disconnected unrecoverably')}
                  >
                    Mark Failed
                  </ChitiButton>
                )}
              </div>

              {actorKind === 'ASTROLOGER' && (
                <ChitiButton
                  variant="primary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void transitionState('COMPLETED')}
                >
                  Complete &amp; Close Session
                </ChitiButton>
              )}
            </div>
          </ChitiCard.Body>
        </ChitiCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live Media & Persistent Chat */}
        <div className="lg:col-span-7 space-y-4">
          {isMediaChannel && (
            <ChitiCard variant="elevated" padding="md">
              <ChitiCard.Header
                title={`${booking.channel} Media Plane (Sabha WebRTC)`}
                description={mediaStatus}
                action={
                  <ChitiButton variant="outline" size="sm" onClick={handleToggleMute}>
                    {micMuted ? 'Unmute Mic' : 'Mute Mic'}
                  </ChitiButton>
                }
              />
              <ChitiCard.Body>
                {booking.channel === 'VIDEO' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-40 rounded-lg object-cover"
                      style={{ background: 'var(--color-surface-2)' }}
                    />
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className="w-full h-40 rounded-lg object-cover"
                      style={{ background: 'var(--color-surface-2)' }}
                    />
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    Audio room provisioned cleanly via Sabha WebRTC signaling and ephemeral ICE config.
                  </p>
                )}
              </ChitiCard.Body>
            </ChitiCard>
          )}

          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header title="Session Chat & Timeline" />
            <ChitiCard.Body>
              <div className="space-y-2 max-h-80 overflow-y-auto mb-4">
                {(messages ?? []).length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    No messages yet. Say namaste below to start the dialogue.
                  </p>
                ) : (
                  messages.map((m: any) => (
                    <div
                      key={m.id}
                      className="p-2.5 rounded-lg text-sm"
                      style={{
                        background:
                          m.senderRole === actorKind
                            ? 'color-mix(in srgb, var(--color-brand-primary) 10%, var(--color-surface-1))'
                            : 'var(--color-surface-2)',
                      }}
                    >
                      <div className="text-[11px] font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                        {m.senderRole}
                      </div>
                      <div>{m.body}</div>
                    </div>
                  ))
                )}
              </div>

              {!isTerminal && (
                <form onSubmit={handleSendChat} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <ChitiInput
                      label="Send Message"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Write your question or guidance..."
                    />
                  </div>
                  <ChitiButton type="submit" variant="primary" size="md" loading={busy}>
                    Send
                  </ChitiButton>
                </form>
              )}
            </ChitiCard.Body>
          </ChitiCard>
        </div>

        {/* Right: Chart Snapshot, Kashi Handover, Private Notes & Deliverables */}
        <div className="lg:col-span-5">
          <ChitiTabs defaultValue="context" variant="segmented">
            <ChitiTabs.List aria-label="Consultation Tools">
              <ChitiTabs.Tab value="context">Chart &amp; Context</ChitiTabs.Tab>
              <ChitiTabs.Tab value="deliverable">Deliverable</ChitiTabs.Tab>
              {actorKind === 'ASTROLOGER' && <ChitiTabs.Tab value="notes">Private Notes</ChitiTabs.Tab>}
            </ChitiTabs.List>

            <ChitiTabs.Panel value="context">
              <div className="space-y-4 pt-3">
                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Header title="Verified Birth Context & Question" />
                  <ChitiCard.Body>
                    <div className="space-y-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                      <div><strong>Question:</strong> {booking.customerQuestion}</div>
                      {booking.calculationSnapshot && (
                        <div>
                          <strong>Lagna:</strong> {booking.calculationSnapshot.lagna?.rashiName} ·{' '}
                          <strong>Moon:</strong> {booking.calculationSnapshot.moon?.rashiName} ·{' '}
                          <strong>Dasha:</strong> {booking.calculationSnapshot.dasha?.currentMahadasha}/
                          {booking.calculationSnapshot.dasha?.currentAntardasha}
                        </div>
                      )}
                    </div>
                  </ChitiCard.Body>
                </ChitiCard>

                {/* Kashi Handover Context Interface */}
                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Header
                    title="Kashi Sahayak Handover Packet"
                    action={
                      <ChitiBadge variant={kashiHandover?.authorized ? 'success' : 'default'}>
                        {kashiHandover?.authorized ? 'Consented' : 'Not Shared'}
                      </ChitiBadge>
                    }
                  />
                  <ChitiCard.Body>
                    {actorKind === 'SEEKER' ? (
                      <div className="space-y-3">
                        <ChitiCheckbox
                          label="Share concern summary with practitioner"
                          checked={shareConcern}
                          onChange={(e) => setShareConcern(e.target.checked)}
                        />
                        <ChitiCheckbox
                          label="Share canonical Jyotish snapshot"
                          checked={shareSnapshot}
                          onChange={(e) => setShareSnapshot(e.target.checked)}
                        />
                        <ChitiTextarea
                          label="Optional Kashi Context Excerpt"
                          value={handoverExcerpt}
                          onChange={(e) => setHandoverExcerpt(e.target.value)}
                          placeholder="Paste or review your brief concern summary from Kashi..."
                        />
                        <div className="flex flex-wrap gap-2">
                          <ChitiButton
                            variant="primary"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleHandoverConsent('GRANT')}
                          >
                            Authorize Handover
                          </ChitiButton>
                          {kashiHandover?.authorized && (
                            <ChitiButton
                              variant="destructive"
                              size="sm"
                              disabled={busy}
                              onClick={() => void handleHandoverConsent('REVOKE')}
                            >
                              Revoke Consent
                            </ChitiButton>
                          )}
                        </div>
                      </div>
                    ) : kashiHandover?.authorized ? (
                      <div className="text-xs space-y-1" style={{ color: 'var(--color-text-secondary)' }}>
                        <div><strong>Scopes:</strong> {kashiHandover.allowedScopes.join(', ')}</div>
                        <div><strong>Excerpt:</strong> {kashiHandover.summaryExcerpt || 'No text excerpt included.'}</div>
                      </div>
                    ) : (
                      <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                        Seeker has not authorized Kashi AI handover context for this session.
                      </p>
                    )}
                  </ChitiCard.Body>
                </ChitiCard>
              </div>
            </ChitiTabs.Panel>

            <ChitiTabs.Panel value="deliverable">
              <div className="pt-3">
                {actorKind === 'ASTROLOGER' ? (
                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Header
                      title="Post-Session Recommendations"
                      action={
                        <ChitiBadge variant={deliverable?.isPublished ? 'success' : 'warning'}>
                          {deliverable?.isPublished ? 'Published to Seeker' : 'Draft Only'}
                        </ChitiBadge>
                      }
                    />
                    <ChitiCard.Body>
                      <div className="space-y-3">
                        <ChitiTextarea
                          label="Consultation Summary"
                          value={delivSummary}
                          onChange={(e) => setDelivSummary(e.target.value)}
                        />
                        <ChitiTextarea
                          label="Recommendations"
                          value={delivRecs}
                          onChange={(e) => setDelivRecs(e.target.value)}
                        />
                        <ChitiInput
                          label="Suggested Remedies (comma separated)"
                          value={delivRemedies}
                          onChange={(e) => setDelivRemedies(e.target.value)}
                          placeholder="Vishnu Sahasranama recitation, Thursday fasting"
                        />
                        <div className="flex flex-wrap gap-2">
                          <ChitiButton
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleSaveDeliverable(false)}
                          >
                            Save Private Draft
                          </ChitiButton>
                          <ChitiButton
                            variant="primary"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleSaveDeliverable(true)}
                          >
                            Publish to Seeker
                          </ChitiButton>
                        </div>
                      </div>
                    </ChitiCard.Body>
                  </ChitiCard>
                ) : deliverable ? (
                  <ChitiCard variant="elevated" padding="md">
                    <ChitiCard.Header
                      title="Astrologer Summary & Recommendations"
                      action={<ChitiBadge variant="success">Published</ChitiBadge>}
                    />
                    <ChitiCard.Body>
                      <div className="space-y-3 text-sm">
                        <div>
                          <strong>Summary:</strong>
                          <p style={{ color: 'var(--color-text-secondary)' }}>{deliverable.summary}</p>
                        </div>
                        <div>
                          <strong>Recommendations:</strong>
                          <p style={{ color: 'var(--color-text-secondary)' }}>{deliverable.recommendations}</p>
                        </div>
                        {(deliverable.remedies?.length ?? 0) > 0 && (
                          <div>
                            <strong>Remedies / Upayas:</strong>
                            <ul className="list-disc pl-5 text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                              {deliverable.remedies.map((r: string, i: number) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </ChitiCard.Body>
                  </ChitiCard>
                ) : (
                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Header
                      title="No published deliverable yet"
                      description="Your astrologer has not published a post-session summary yet."
                    />
                  </ChitiCard>
                )}
              </div>
            </ChitiTabs.Panel>

            {actorKind === 'ASTROLOGER' && (
              <ChitiTabs.Panel value="notes">
                <div className="pt-3">
                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Header
                      title="Practitioner Private Notes"
                      description="Strictly private — never serialized or visible to Seekers or external parties."
                    />
                    <ChitiCard.Body>
                      <div className="space-y-3">
                        <ChitiTextarea
                          label="Clinical Observation Notes"
                          value={privateNotes}
                          onChange={(e) => setPrivateNotes(e.target.value)}
                          placeholder="Internal Dasha timings, chart observations..."
                        />
                        <ChitiButton variant="primary" size="sm" disabled={busy} onClick={handleSaveNotes}>
                          Save Private Notes
                        </ChitiButton>
                      </div>
                    </ChitiCard.Body>
                  </ChitiCard>
                </div>
              </ChitiTabs.Panel>
            )}
          </ChitiTabs>
        </div>
      </div>
    </div>
  );
}
