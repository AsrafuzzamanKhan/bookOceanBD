// Admin: copy-ready messages and "Add to catalogue".
import { useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useNavigate } from 'react-router-dom';
import { FiCheck, FiCopy } from 'react-icons/fi';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { showSuccessToast } from '../../../utils/toast';
import { MESSAGE_TYPES, buildMessage, suggestedMessage } from '../../../utils/preorderMessages';
import { secondaryBtn, primaryBtn, ErrorBox } from '../../PreOrder/formParts';

const CopyText = ({ id, label, text, lang }) => {
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* clipboard blocked: the text can still be selected */ }
    };
    return (
        <div>
            <div className="flex items-center justify-between gap-3 mb-2">
                <h3 id={id} className="text-sm font-semibold text-gray-900 dark:text-white">{label}</h3>
                <button type="button" onClick={copy} className={`${secondaryBtn} !px-3`} aria-describedby={id} aria-label={copied ? `${label} copied` : `Copy ${label}`}>
                    {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}<span aria-hidden="true">{copied ? 'Copied' : 'Copy'}</span>
                </button>
            </div>
            <pre lang={lang} tabIndex={0} aria-labelledby={id} className="whitespace-pre-wrap break-words font-sans text-sm leading-6 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-3 text-gray-900 dark:text-gray-100">{text}</pre>
        </div>
    );
};
CopyText.propTypes = { id: PropTypes.string.isRequired, label: PropTypes.string.isRequired, text: PropTypes.string.isRequired, lang: PropTypes.string };

export const PreorderMessages = ({ p, settings }) => {
    const [type, setType] = useState(() => suggestedMessage(p));
    const msg = buildMessage(type, p, settings || {});
    const chip = (on) => `shrink-0 inline-flex items-center min-h-[44px] px-3.5 rounded-full border text-sm font-semibold whitespace-nowrap ${on
        ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white'
        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-gray-400'}`;
    return (
        <div className="flex flex-col gap-4">
            <div className="flex gap-2 w-0 min-w-full overflow-x-auto no-scrollbar pb-1" role="group" aria-label="Choose a message">
                {MESSAGE_TYPES.map((t) => (
                    <button key={t.id} type="button" aria-pressed={type === t.id} onClick={() => setType(t.id)} className={chip(type === t.id)}>{t.label}</button>
                ))}
            </div>
            {msg.missing ? (
                <p className="text-sm text-gray-700 dark:text-gray-300">{msg.missing}</p>
            ) : (
                <>
                    <CopyText id="msg-en" label="English" text={msg.en} lang="en" />
                    <p className="text-xs text-gray-600 dark:text-gray-400">Paste into SMS, WhatsApp or Messenger. Nothing is sent from here.</p>
                </>
            )}
        </div>
    );
};
PreorderMessages.propTypes = { p: PropTypes.object.isRequired, settings: PropTypes.object };

// "Add to catalogue": makes a draft book (not published)
export const AddToCatalogue = ({ p, onSaved }) => {
    const [axiosSecure] = useAxiosSecure();
    const navigate = useNavigate();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    if (p.request.bookRef) {
        return <p className="text-sm text-gray-700 dark:text-gray-300">This book is already in the catalogue: <Link to={`/book/x/${p.request.bookRef.id}`} className="inline-flex items-center min-h-[44px] font-semibold text-blue-700 dark:text-blue-300 underline">{p.request.bookRef.name}</Link></p>;
    }
    if (p.catalogueBook) {
        return <p className="text-sm text-gray-700 dark:text-gray-300">Published: <Link to={`/book/x/${p.catalogueBook.id}`} className="inline-flex items-center min-h-[44px] font-semibold text-blue-700 dark:text-blue-300 underline">{p.catalogueBook.name}</Link></p>;
    }
    const create = async () => {
        setBusy(true);
        setError('');
        try {
            const { data } = await axiosSecure.post(`/admin/preorders/${p._id}/draft-book`);
            showSuccessToast(data.already ? 'Draft already exists' : 'Draft book created (not published)');
            onSaved();
        } catch (err) {
            setError(err?.response?.data?.message || "Couldn't create the draft.");
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="flex flex-col gap-3">
            <p className="text-sm text-gray-700 dark:text-gray-300">Creates a draft book from this request. It stays hidden from the shop until you add the cover and stock and publish it.</p>
            {error && <ErrorBox>{error}</ErrorBox>}
            <div className="flex flex-col sm:flex-row gap-3">
                {p.draftBookId ? (
                    <button type="button" onClick={() => navigate(`/dashboard/addBook?draft=${p.draftBookId}`)} className={primaryBtn}>Finish and publish draft</button>
                ) : (
                    <button type="button" onClick={create} disabled={busy} className={secondaryBtn}>{busy ? 'Creating...' : 'Add to catalogue (draft)'}</button>
                )}
                <Link to="/dashboard/bookDrafts" className="inline-flex items-center min-h-[44px] px-1 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline">All book drafts</Link>
            </div>
        </div>
    );
};
AddToCatalogue.propTypes = { p: PropTypes.object.isRequired, onSaved: PropTypes.func.isRequired };
