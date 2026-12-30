// Admin: draft books made from pre-orders ("Add to catalogue").
// Drafts are never shown in the shop; "Finish and publish" opens the
// normal Add Book form filled in from the draft.
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiBookOpen, FiExternalLink } from 'react-icons/fi';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { showSuccessToast, showConfirm } from '../../../utils/toast';
import { formatTaka } from '../../../utils/price';
import { formatDate, adminPreorderPath } from '../../../utils/preorder';
import { card, primaryBtn, secondaryBtn, ErrorBox } from '../../PreOrder/formParts';

const AdminBookDrafts = () => {
    const [axiosSecure] = useAxiosSecure();
    const [tab, setTab] = useState('draft');
    const [error, setError] = useState('');
    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['admin-book-drafts', tab],
        queryFn: async () => (await axiosSecure.post('/admin/book-drafts/list', { status: tab })).data,
    });
    const drafts = data?.drafts || [];

    const remove = async (d) => {
        const ok = await showConfirm({ title: 'Delete this draft?', text: d.name || 'Untitled draft', confirmText: 'Delete', danger: true });
        if (!ok) return;
        setError('');
        try {
            await axiosSecure.post(`/admin/book-drafts/${d._id}/delete`);
            showSuccessToast('Draft deleted');
            refetch();
        } catch (err) {
            setError(err?.response?.data?.message || "Couldn't delete the draft.");
        }
    };

    const tabBtn = (on) => `inline-flex items-center min-h-[44px] px-4 rounded-full border text-sm font-semibold ${on
        ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white'
        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-gray-400'}`;

    return (
        <div className="pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">
            <Helmet><title>Book drafts | Admin</title></Helmet>
            <div className="mb-5">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Book drafts</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Books added from pre-orders. They stay hidden from the shop until you finish and publish them.</p>
            </div>
            <div className="flex gap-2 mb-5" role="group" aria-label="Show">
                <button type="button" aria-pressed={tab === 'draft'} onClick={() => setTab('draft')} className={tabBtn(tab === 'draft')}>Drafts</button>
                <button type="button" aria-pressed={tab === 'published'} onClick={() => setTab('published')} className={tabBtn(tab === 'published')}>Published</button>
            </div>
            {error && <div className="mb-4 max-w-lg"><ErrorBox>{error}</ErrorBox></div>}
            {isPending ? (
                <div className={`${card} h-48 animate-pulse`} aria-busy="true" aria-label="Loading drafts" />
            ) : isError ? (
                <div className="flex flex-col gap-3 max-w-lg">
                    <ErrorBox>We couldn&apos;t load the drafts.</ErrorBox>
                    <button type="button" onClick={() => refetch()} className={`${secondaryBtn} self-start`}>Try again</button>
                </div>
            ) : drafts.length === 0 ? (
                <div className={`${card} p-8 text-center`}>
                    <FiBookOpen className="mx-auto text-3xl text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <p className="mt-2 font-medium text-gray-900 dark:text-white">{tab === 'draft' ? 'No drafts.' : 'Nothing published from drafts yet.'}</p>
                    {tab === 'draft' && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Open a pre-order and choose &quot;Add to catalogue&quot;.</p>}
                </div>
            ) : (
                <ul className="flex flex-col gap-3">
                    {drafts.map((d) => (
                        <li key={d._id} className={`${card} p-5 flex flex-wrap items-center justify-between gap-4`}>
                            <div className="min-w-0">
                                <h2 className="text-base font-semibold text-gray-900 dark:text-white break-words">{d.name || <span className="italic text-gray-600 dark:text-gray-400">No title yet</span>}</h2>
                                <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-300">
                                    {[d.author, d.cover, d.price ? formatTaka(d.price) : null].filter(Boolean).join(' · ') || 'No details yet'}
                                </p>
                                <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                                    From <Link to={adminPreorderPath(d.source?.preorderId)} className="inline-flex items-center min-h-[24px] font-mono font-semibold text-blue-700 dark:text-blue-300 hover:underline">{d.source?.number}</Link>
                                    {' · '}{formatDate(d.status === 'published' ? d.publishedAt : d.createdAt)}
                                    {d.amazonUrl && <> · <a href={d.amazonUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 min-h-[24px] font-semibold text-blue-700 dark:text-blue-300 hover:underline">Amazon <FiExternalLink aria-hidden="true" /></a></>}
                                </p>
                            </div>
                            {d.status === 'draft' ? (
                                <div className="flex flex-wrap gap-2">
                                    <Link to={`/dashboard/addBook?draft=${d._id}`} className={primaryBtn}>Finish and publish</Link>
                                    <button type="button" onClick={() => remove(d)} className={secondaryBtn}>Delete</button>
                                </div>
                            ) : (
                                d.bookId && <Link to={`/book/${String(d.name || 'book').replace(/\s/g, '_')}/${d.bookId}`} className={secondaryBtn}>View book</Link>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default AdminBookDrafts;
