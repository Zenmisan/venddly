import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api';
import { queryKeys } from '../../api/endpoints';
import { getBanks, moneyKeys, resolveAccount, setupPayout } from '../../api/money';
import { Banner } from '../../components/ui/Banner';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { CONSENTS } from '../../legal/consents';
import { legalPath } from '../../legal/documents';
import { recordConsents } from '../../legal/recordConsents';
import { NoteCard } from '../onboarding/StepFrame';
import { validateAccountNumber } from '../onboarding/validate';

/**
 * Payout bank account form (onboarding step 8 and Settings > Payout bank account).
 * GET /banks, POST /payout-setup/resolve for the account name, then the Part 8 tick box is
 * recorded (POST /consents) and POST /payout-setup creates the Paystack subaccount.
 */
export function usePayoutForm({ storeId, businessName, initial }: { storeId: string | null; businessName: string; initial?: { bankCode?: string; accountNumber?: string } }) {
  const qc = useQueryClient();
  const banks = useQuery({ queryKey: moneyKeys.banks, queryFn: () => getBanks(api), staleTime: 24 * 3_600_000 });
  const [bankCode, setBankCode] = useState(initial?.bankCode ?? '');
  const [accountNumber, setAccountNumber] = useState(initial?.accountNumber ?? '');
  const [accountName, setAccountName] = useState('');
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<{ bank?: string; account?: string; agree?: string; form?: string }>({});
  const lookupId = useRef(0);

  const lookUp = async (bank: string, number: string) => {
    setAccountName('');
    if (!bank || !storeId || validateAccountNumber(number)) return;
    const id = ++lookupId.current;
    setChecking(true);
    setErrors((e) => ({ ...e, account: undefined }));
    try {
      const r = await resolveAccount(api, storeId, { bankCode: bank, accountNumber: number });
      if (id === lookupId.current) setAccountName(r.accountName);
    } catch {
      if (id === lookupId.current) setErrors((e) => ({ ...e, account: 'We could not find this account. Check the number and bank.' }));
    } finally {
      if (id === lookupId.current) setChecking(false);
    }
  };

  /** Returns true when the account is saved. */
  const submit = async (): Promise<boolean> => {
    const next = {
      bank: bankCode ? undefined : 'Choose your bank.',
      account: validateAccountNumber(accountNumber) ?? (accountName || checking ? undefined : 'We could not find this account. Check the number and bank.'),
      agree: agreed ? undefined : 'Tick the box to agree before you continue.',
    };
    setErrors(next);
    if (next.bank || next.account || next.agree || !storeId) {
      if (!storeId) setErrors((e) => ({ ...e, form: 'Create your store first.' }));
      return false;
    }
    setSaving(true);
    try {
      await recordConsents('bankAccount', storeId);
      const bankName = banks.data?.items.find((b) => b.code === bankCode)?.name ?? bankCode;
      await setupPayout(api, storeId, { businessName: businessName.trim() || accountName, bankCode, bankName, accountNumber, acceptedPaymentsTerms: true });
      await Promise.all([qc.invalidateQueries({ queryKey: moneyKeys.all(storeId) }), qc.invalidateQueries({ queryKey: queryKeys.statusStrip(storeId) })]);
      return true;
    } catch {
      setErrors({ form: 'We could not save your bank account. Check your connection and try again.' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const fields: ReactNode = (
    <>
      {errors.form && <Banner tone="danger" title={errors.form} />}
      {banks.isError && <Banner tone="danger" title="We could not load the bank list. Refresh the page to try again." />}
      <Select
        label="Bank"
        value={bankCode}
        error={errors.bank}
        disabled={banks.isPending}
        onChange={(e) => {
          setBankCode(e.target.value);
          void lookUp(e.target.value, accountNumber);
        }}
      >
        <option value="" disabled>
          {banks.isPending ? 'Loading banks...' : 'Choose your bank'}
        </option>
        {(banks.data?.items ?? []).map((b) => (
          <option key={b.code} value={b.code}>
            {b.name}
          </option>
        ))}
      </Select>
      <Input
        label="Account number"
        inputMode="numeric"
        maxLength={10}
        placeholder="0123456789"
        value={accountNumber}
        error={errors.account}
        hint={checking ? 'Checking the account name...' : undefined}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, '');
          setAccountNumber(v);
          void lookUp(bankCode, v);
        }}
      />
      {accountName && (
        <NoteCard tone="success" title="Account verified">
          {accountName}
        </NoteCard>
      )}
      <p className="type-body-sm text-fg-secondary">{CONSENTS.bankAccount.note}</p>
      <Checkbox
        checked={agreed}
        onChange={(e) => setAgreed(e.target.checked)}
        error={errors.agree}
        label={
          <>
            This account is mine, and I agree to the{' '}
            <Link to={legalPath('payments')} target="_blank" rel="noopener" className="text-accent underline underline-offset-2">
              Payments Terms
            </Link>
            , including how refunds and chargebacks are recovered.
          </>
        }
      />
    </>
  );

  return { fields, submit, busy: checking || saving, saving, bankCode, accountNumber, accountName };
}
