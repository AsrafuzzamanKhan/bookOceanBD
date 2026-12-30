import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from './useAuth';
import useCart from './useCart';
import useAxiosSecure from './useAxiosSecure';
import { CartContext } from '../providers/CartProvider/CartProvider';
import { showSuccessToast, showErrorToast, showConfirm } from '../utils/toast';
import { trackPixelEvent } from '../utils/fbPixel';
import { salePriceOf } from '../utils/bookFields';

// The site's one "add to cart" action, shared by the book page and the
// book cards. Same request, same AddToCart pixel event and same messages
// the book page always used - just in one place.
//
//   const { addToCart } = useAddToCart();
//   addToCart(book)                         add one copy, open the cart
//   addToCart(book, { buyNow: true })       add, then go to checkout
//   addToCart(book, { quantity: 3 })        make it 3 more copies (capped
//                                           at stock by the server)
const useAddToCart = () => {
    const { user } = useAuth();
    const [cart, refetch] = useCart();
    const [axiosSecure] = useAxiosSecure();
    const { setIsOpen } = useContext(CartContext);
    const navigate = useNavigate();

    const addToCart = async (book, { buyNow = false, quantity = 1 } = {}) => {
        if (!user) {
            const confirmed = await showConfirm({
                title: 'Please Login',
                text: "You won't be able to Add to cart!",
                confirmText: 'Login now',
            });
            if (confirmed) navigate('/login');
            return false;
        }

        const { category, name, image, _id, author } = book;
        const discountPrice = salePriceOf(book);
        const cartItem = { bookId: _id, category, name, author, image, discountPrice, email: user?.email, quantity: 1 };
        const wanted = Math.max(1, parseInt(quantity, 10) || 1);
        const before = cart?.find((item) => item.bookId === _id)?.quantity || 0;

        try {
            // POST /carts adds one copy (or one more, if it's already in the cart)
            const { data } = await axiosSecure.post('/carts', cartItem);
            if (!(data.insertedId || data.modifiedCount > 0 || data.matchedCount > 0)) return false;

            let finalQty = data.quantity;
            let maxQty = data.maxQty;
            // more than one copy picked: set the line's total quantity with
            // the cart's own update route (PATCH /carts/:id clamps to stock)
            if (wanted > 1) {
                const lineId = data.insertedId
                    || cart?.find((item) => item.bookId === _id)?._id;
                if (lineId) {
                    const patched = await axiosSecure.patch(`/carts/${lineId}`, { quantity: before + wanted });
                    finalQty = patched.data.quantity;
                    maxQty = patched.data.maxQty;
                }
            }
            const added = Math.max(1, (finalQty || 1) - before);

            trackPixelEvent('AddToCart', {
                content_ids: [_id],
                content_name: name,
                content_type: 'product',
                contents: [{ id: _id, quantity: wanted > 1 ? added : 1 }],
                value: wanted > 1 ? discountPrice * added : discountPrice,
                currency: 'BDT',
            });
            refetch();
            if (buyNow) {
                navigate('/checkout');
                return true;
            }
            setIsOpen(true);
            // quantity is capped at current stock (see POST /carts) - let
            // the customer know if adding another copy didn't actually
            // do anything because they're already at the stock limit
            if (before > 0 && finalQty >= maxQty && finalQty - before < wanted) {
                showSuccessToast(`Already ${finalQty} in your cart`, "That's all we have in stock right now.");
            } else if (before > 0) {
                showSuccessToast('Added another copy', `${finalQty} in your cart now.`);
            } else if (finalQty > 1) {
                showSuccessToast('Added to cart', `${finalQty} copies in your cart.`);
            } else {
                showSuccessToast('Add to the cart');
            }
            return true;
        } catch (err) {
            showErrorToast('Could not add to cart', err.response?.data?.message || err.message);
            return false;
        }
    };

    return { addToCart };
};

export default useAddToCart;
