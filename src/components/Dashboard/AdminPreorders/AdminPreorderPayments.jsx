// Admin: "Payments to check" - submitted advance payments, newest first.
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { FiInbox } from 'react-icons/fi';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { card, secondaryBtn, ErrorBox } from '../../PreOrder/formParts';
import { PaymentFacts, PaymentActions, PAYMENT_RECORD_LABEL } from './PaymentCheck';

const TABS = ['pending', 'mismatch', 'correction', 'rejected', 'approved'];

const AdminPreorderPayments = () => {
    const [axiosSecure] = useAxiosSecure();
    const [status, setStatus] = useState('pending');
    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['admin-preorder-payments', status],
        queryFn: async () => (await axiosSecure.post('/admin/preorder-payments/list', { status })).data,
    });
    const chip = (on) => `shrink-0 inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border text-sm font-semibold whitespace-nowrap ${on
        ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white'
        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-gray-400'}`;
    const items = data?.items || [];

    return (
        <div className="pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">
            <Helmet><title>Payments to check | Admin</title></Helmet>
            <div className="mb-5">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payments to check</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Pre-order advances sent by bKash or Nagad. Find each one in our account before approving it.</p>
            </div>

            <div className="flex gap-2 w-0 min-w-full overflow-x-auto no-scrollbar pb-1 mb-4" role="group" aria-label="Filter payments">
                {TABS.map((t) => (
                    <button key={t} type="button" aria-pressed={status === t} onClick={() => setStatus(t)} className={chip(status === t)}>{PAYMENT_RECORD_LABEL[t]}</button>
                ))}
            </div>

            {isPending ? (
                <div className={`${card} h-48 animate-pulse`} aria-busy="true" aria-label="Loading payments" />
            ) : isError ? (
                <div className="flex flex-col gap-3 max-w-lg">
                    <ErrorBox>We couldn&apos;t load the payments.</ErrorBox>
                    <button type="button" onClick={() => refetch()} className={`${secondaryBtn} self-start`}>Try again</button>
                </div>
            ) : items.length === 0 ? (
                <div className={`${card} p-8 text-center`}>
                    <FiInbox className="mx-auto text-3xl text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <p className="mt-2 font-medium text-gray-900 dark:text-white">{status === 'pending' ? 'No payments to check.' : 'Nothing here.'}</p>
                </div>
            ) : (
                <ul className="flex flex-col gap-4">
                    {items.map((pay) => (
                        <li key={pay._id} className={`${card} p-5`}>
                            <PaymentFacts pay={pay} showLink />
                            {pay.status === 'pending' && (
                                <div className="mt-5 pt-5 border-t border-gray-200 dark:border-gray-700">
                                    <PaymentActions pay={pay} onDone={refetch} />
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default AdminPreorderPayments;
