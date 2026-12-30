
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";
import { Helmet } from 'react-helmet-async';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resizeImageFile, uploadToCloudinary } from '../../../utils/image';

// full cover image cap - plenty of resolution for a zoomed-in product view,
// well below what an unedited phone/camera photo comes in at (often 3000px+
// and several MB), so uploads are faster and the book detail page stays fast
const FULL_IMAGE_MAX_DIMENSION = 1200;

// human-readable names for the error summary below
const FIELD_LABELS = {
    name: 'Book name',
    author: 'Author name',
    category: 'Category',
    price: 'Price',
    discount: 'Discount (%)',
    cover: 'Cover',
    quantity: 'Quantity',
    new: 'New',
    best: 'Best Selling',
    description: 'Description',
    publisher: 'Publisher',
    language: 'Language',
    page: 'Page',
    isbn10: 'ISBN-10',
    isbn13: 'ISBN-13',
    itemWeight: 'Item Weight',
    dimensions: 'Dimensions',
    image: 'Item image',
};

const AddBooks = () => {
    const [axiosSecure] = useAxiosSecure()
    const [addLoading, setAddLoading] = useState(false)
    // formState.errors is read below so a failed validation is actually
    // visible - handleSubmit(onSubmit) with no onInvalid handler otherwise
    // silently does nothing on submit whenever any required field (every
    // field here) is empty or, for the "Pick one" selects, never touched -
    // with zero feedback, which reads exactly like "nothing happened, no
    // success toast" even though the book was never sent to the server.
    const { register, reset, handleSubmit, setValue, getValues, formState: { errors } } = useForm();
    const queryClient = useQueryClient()

    // "Finish and publish" from a pre-order: ?draft=<id> fills in what the
    // draft already knows. The draft itself is never shown in the shop.
    const [searchParams, setSearchParams] = useSearchParams()
    const draftId = searchParams.get('draft')
    const [draft, setDraft] = useState(null)
    useEffect(() => {
        if (!draftId) { setDraft(null); return; }
        let cancelled = false
        axiosSecure.get(`/admin/book-drafts/${draftId}`).then(({ data }) => {
            if (cancelled || !data) return
            setDraft(data)
            const fill = (field, value) => { if (value && !getValues(field)) setValue(field, value) }
            fill('name', data.name)
            fill('author', data.author)
            fill('cover', data.cover)
            fill('price', data.price ? String(data.price) : '')
        }).catch(() => setDraft(null))
        return () => { cancelled = true }
    }, [draftId, axiosSecure, getValues, setValue])

    const onSubmit = async data => {
        console.log('add book data', data);
        setAddLoading(true)
        try {
            const file = data.image[0];
            const [fullBlob, thumbBlob] = await Promise.all([
                resizeImageFile(file, FULL_IMAGE_MAX_DIMENSION),
                resizeImageFile(file),
            ]);

            const [fullRes, thumbRes] = await Promise.all([
                uploadToCloudinary(fullBlob),
                uploadToCloudinary(thumbBlob),
            ]);

            if (!fullRes.success) throw new Error('Cover image upload failed');

            const imaURL = fullRes.data.display_url;
            const thumbURL = thumbRes.success ? thumbRes.data.display_url : imaURL;

            const { name, price, discount, category, description, publisher, language, page, isbn10, isbn13, itemWeight, dimensions, author, quantity, best, cover, new: newBook } = data;
            const stockCount = parseInt(quantity, 10) || 0;
            // available is derived from quantity - no stock means unavailable,
            // regardless of what was typed here
            const newBookItem = { name, price: parseFloat(price), discount: parseFloat(discount), category, description, publisher, language, page, isbn10, isbn13, itemWeight, dimensions, image: imaURL, thumbnail: thumbURL, author, quantity: stockCount, available: stockCount > 0 ? 'true' : 'false', best, cover, newBook }
            console.log(newBookItem)
            const res = await axiosSecure.post('/books', newBookItem)
            console.log('Post in database', res);
            if (res.data.insertedId) {
                // see the matching comment in UpdateBook.jsx - the shared
                // 5-minute staleTime (main.jsx) means the catalog listing
                // (['booksData']) wouldn't otherwise pick up a just-added
                // book until that cache expired on its own
                queryClient.invalidateQueries({ queryKey: ['booksData'] })
                if (draft?.status === 'draft') {
                    try {
                        await axiosSecure.post(`/admin/book-drafts/${draft._id}/published`, { bookId: res.data.insertedId })
                    } catch { /* the book is saved; the draft can be removed from the drafts page */ }
                    setDraft(null)
                    setSearchParams({}, { replace: true })
                }
                reset()
                setAddLoading(false)
                showSuccessToast('Book is added successfully!!!')
            }
        } catch (err) {
            console.error(err);
            setAddLoading(false)
            showErrorToast('Failed to add book', err.message)
        }
    };
    return (
        <div className=" container mx-auto">
            <Helmet>
                <title>Book Ocean BD || Add book</title>
            </Helmet>
            <div className="mb-[30px] pt-28 md:pt-28 lg:pt-0 xl:pt-24 min-h-screen">
                <div className='mb-4 flex flex-col items-center '>
                    <h1 className=' bg-gray-800 text-white px-8 py-3 rounded'>Add Book</h1>
                </div>
                <div className='w-full flex items-center justify-center dark:text-white text-black'>
                    <div className=" w-full lg:w-1/2 border p-4 shadow-2xl rounded-[8px] dark:text-white dark:border-0">
                        {draft && (
                            <div role="status" className="mb-4 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm text-gray-900 dark:text-gray-100">
                                {draft.status === 'draft' ? (
                                    <>Filling in from the draft for pre-order <strong className="font-mono">{draft.source?.number}</strong>. Check every field and add the cover photo, stock and details before saving.{draft.amazonUrl && <> <a href={draft.amazonUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-blue-700 dark:text-blue-300 underline">Amazon page</a></>} <Link to="/dashboard/bookDrafts" className="font-semibold text-blue-700 dark:text-blue-300 underline">All drafts</Link></>
                                ) : (
                                    <>This draft was already published.</>
                                )}
                            </div>
                        )}
                        <form onSubmit={handleSubmit(onSubmit)} >
                            {/* name  */}
                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text font-semibold ">Book name*</span>
                                </label>
                                <input type="text" placeholder="Type here" className="input input-bordered w-full"
                                    {...register("name", { required: true })} />
                            </div>
                            {/* author  */}
                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text font-semibold ">Author name*</span>
                                </label>
                                <input type="text" placeholder="Type here" className="input input-bordered w-full"
                                    {...register("author", { required: true })} />
                            </div>
                            {/* category  */}
                            <div className="flex gap-4 w-full">
                                <div className="form-control w-full ">
                                    <label className="label">
                                        <span className="label-text font-semibold">Category*</span>

                                    </label>
                                    <select defaultValue='' className="select select-bordered capitalize "  {...register("category", { required: true })}>
                                        <option value="" disabled>Pick one</option>
                                        <option>barnes & noble</option>
                                        <option>biography</option>
                                        <option>children's</option>
                                        <option>classics</option>
                                        <option>comics</option>
                                        <option>crime</option>
                                        <option>deluxe edition</option>
                                        <option>fantasy</option>
                                        <option>fiction</option>
                                        <option>horror</option>
                                        <option>history</option>
                                        <option>islamic</option>
                                        <option>manga</option>
                                        <option>mythology</option>
                                        <option>non-fiction</option>
                                        <option>poetry</option>
                                        <option>romance</option>
                                        <option>science fiction</option>
                                        <option>thriller</option>
                                    </select>

                                </div>
                                {/* price  */}
                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text font-semibold ">Price*</span>
                                    </label>
                                    <input type="number" placeholder="Type here" className="input input-bordered w-full"
                                        {...register("price", { required: true })} />
                                </div>
                            </div>
                            <div className='flex gap-4 w-full'>
                                {/* hardcover / paperback  */}
                                <div className="form-control w-full ">
                                    <label className="label">
                                        <span className="label-text font-semibold">cover*</span>

                                    </label>
                                    <select defaultValue='' className="select select-bordered capitalize"  {...register("cover", { required: true })}>
                                        <option value="" disabled>Pick one</option>
                                        <option value="hardcover">Hardcover</option>
                                        <option value="paperback">Paperback</option>
                                        <option value="leather bound">Leather Bound</option>
                                    </select>

                                </div>
                                {/* quantity - stock count; available is derived from this */}
                                <div className="form-control w-full ">
                                    <label className="label">
                                        <span className="label-text font-semibold">Quantity*</span>
                                    </label>
                                    <input type="number" min="0" placeholder="0" className="input input-bordered w-full"
                                        {...register("quantity", { required: true, min: 0 })} />
                                </div>
                                {/* discount - per-book, replaces the old site-wide fixed 5% */}
                                <div className="form-control w-full ">
                                    <label className="label">
                                        <span className="label-text font-semibold">Discount (%)*</span>
                                    </label>
                                    <input type="number" min="0" max="100" defaultValue="5" placeholder="5" className="input input-bordered w-full"
                                        {...register("discount", { required: true, min: 0, max: 100 })} />
                                </div>
                            </div>
                            {/* new best selling  */}
                            <div className='flex gap-4 w-full'>
                                {/* new*/}
                                <div className="form-control w-full ">
                                    <label className="label">
                                        <span className="label-text font-semibold">New*</span>

                                    </label>
                                    <select defaultValue='' className="select select-bordered uppercase"  {...register("new", { required: true })}>
                                        <option value="" disabled>Pick one</option>
                                        <option value="true">True</option>
                                        <option value="false">False</option>
                                    </select>

                                </div>
                                {/* best selling  */}
                                <div className="form-control w-full ">
                                    <label className="label">
                                        <span className="label-text font-semibold">Best Selling*</span>

                                    </label>
                                    <select defaultValue='' className="select select-bordered uppercase"  {...register("best", { required: true })}>
                                        <option value="" disabled>Pick one</option>
                                        <option value="true">True</option>
                                        <option value="false">False</option>
                                    </select>

                                </div>
                            </div>

                            <div className='mt-2'>

                            </div>

                            {/* details  */}
                            <div className='grid grid-cols-2 gap-4'>
                                {/* Description */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Description</span>

                                    </label>
                                    <textarea className="textarea textarea-bordered h-24" placeholder="Description"
                                        {...register("description", { required: true })}></textarea>

                                </div>
                                {/* Publisher  */}
                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text font-semibold ">Publisher*</span>
                                    </label>
                                    <input type="text" placeholder="Type here" className="input input-bordered w-full"
                                        {...register("publisher", { required: true })} />
                                </div>
                                {/* Language  */}
                                <div className="form-control w-full ">
                                    <label className="label">
                                        <span className="label-text font-semibold">Language*</span>

                                    </label>
                                    <select defaultValue='' className="select select-bordered uppercase"  {...register("language", { required: true })}>
                                        <option value="" disabled>Pick one</option>
                                        <option>english</option>
                                        <option>bangla</option>
                                    </select>

                                </div>
                                {/* page  */}
                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text font-semibold ">Page*</span>
                                    </label>
                                    <input type="number" placeholder="Type here" className="input input-bordered w-full"
                                        {...register("page", { required: true })} />
                                </div>
                                {/* ISBN-10  */}
                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text font-semibold ">ISBN-10*</span>
                                    </label>
                                    <input type="text" placeholder="Type here" className="input input-bordered w-full"
                                        {...register("isbn10", { required: true })} />
                                </div>
                                {/* isbn-13  */}
                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text font-semibold ">ISBN-13*</span>
                                    </label>
                                    <input type="text" placeholder="Type here" className="input input-bordered w-full"
                                        {...register("isbn13", { required: true })} />
                                </div>
                                {/* Item Weight  */}
                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text font-semibold ">Item Weight*</span>
                                    </label>
                                    <input type="text" placeholder="Type here" className="input input-bordered w-full"
                                        {...register("itemWeight", { required: true })} />
                                </div>
                                {/* Dimensions   */}
                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text font-semibold ">Dimensions*</span>
                                    </label>
                                    <input type="text" placeholder="Type here" className="input input-bordered w-full"
                                        {...register("dimensions", { required: true })} />
                                </div>
                            </div>


                            {/* fill upload  */}
                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Item image</span>

                                </label>
                                <input type="file" className="file-input file-input-bordered w-full "
                                    {...register("image", { required: true })} />

                            </div>
                            {/* react-hook-form silently skips onSubmit when validation fails
                                and there's no onInvalid handler - this is the only feedback
                                the admin gets when a required field above is empty or a "Pick
                                one" dropdown was never touched */}
                            {Object.keys(errors).length > 0 && (
                                <div className="mt-4 rounded border border-red-300 bg-red-50 dark:bg-red-950 dark:border-red-800 text-red-700 dark:text-red-300 text-sm px-4 py-3">
                                    Please fill in: {Object.keys(errors).map(field => FIELD_LABELS[field] || field).join(', ')}
                                </div>
                            )}

                            {/* submit button  */}
                            {/* <input className=" bg-black w-full text-white mt-4 py-3 rounded hover:scale-105 duration-300 uppercase cursor-pointer hover:text-green-600" type="submit" value="Add Item" /> */}



                            {
                                addLoading ? <div className='text-center mt-1'>
                                    <span className="loading loading-ball loading-xs"></span>
                                    <span className="loading loading-ball loading-sm"></span>
                                    <span className="loading loading-ball loading-md"></span>
                                    <span className="loading loading-ball loading-lg"></span></div>
                                    : <>  <input className=" bg-black w-full text-white mt-4 py-3 rounded hover:bg-gray-900 duration-300 uppercase cursor-pointer " type="submit" value="Add Item" /></>
                            }
                        </form>
                    </div>
                </div>
            </div>
        </div>

    );
};

export default AddBooks;