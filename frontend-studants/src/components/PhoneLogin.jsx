import { useState } from 'react';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function PhoneLogin({ onSuccess }) {
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState('phone');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const sendOTP = async () => {
    if (!/^\+?[1-9]\d{6,14}$/.test(phone)) return toast.error('Enter a valid phone number');
    setLoading(true);
    try {
      await api.post('/auth/otp/send', { phone });
      setStep('otp');
      toast.success('OTP sent to your phone');
    } catch (e) { toast.error(e.message || 'Failed to send OTP'); }
    finally { setLoading(false); }
  };

  const verify = async () => {
    if (code.length !== 6) return toast.error('Enter the 6-digit OTP');
    setLoading(true);
    try {
      const r = await api.post('/auth/otp/verify', { phone, code, name: name || undefined });
      onSuccess(r.user);
    } catch (e) { toast.error(e.message || 'Invalid OTP'); }
    finally { setLoading(false); }
  };

  if (step === 'otp') return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Enter the 6-digit OTP sent to {phone}</p>
      <Input type="text" inputMode="numeric" maxLength={6} placeholder="000000" value={code}
        onChange={e => setCode(e.target.value.replace(/\D/g, ''))} className="text-center text-2xl tracking-[0.5em] font-mono" />
      <Input placeholder="Your name (new users)" value={name} onChange={e => setName(e.target.value)} />
      <Button onClick={verify} disabled={loading} className="w-full">{loading ? 'Verifying...' : 'Verify OTP'}</Button>
      <button onClick={() => setStep('phone')} className="text-sm text-primary hover:underline">Change number</button>
    </div>
  );

  return (
    <div className="space-y-3">
      <Input type="tel" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} />
      <Button onClick={sendOTP} disabled={loading} className="w-full">{loading ? 'Sending...' : 'Send OTP'}</Button>
    </div>
  );
}
