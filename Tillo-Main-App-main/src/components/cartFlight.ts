const reducedMotion = '(prefers-reduced-motion: reduce)';
const phone = '(max-width: 767px)';

// Measure the button before React replaces it with a stepper. The cart mounts on
// the first accepted add, so measure the destination on the following frame.
// Phone layout: the item lands in the floating cart tab at the bottom.
// Website layout (>= 768px): it lands in the cart button of the top DesktopNav.
export function flyToCart(button: HTMLButtonElement, image?: string) {
  const isPhone = matchMedia(phone).matches;
  const scroller = isPhone ? button.closest('main') : null;
  const page = button.closest('.container');
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  requestAnimationFrame(() => {
    if (!page?.isConnected) return;
    const layer = isPhone
      ? page.querySelector<HTMLElement>('.cart-flight-layer')
      : document.querySelector<HTMLElement>('.desk-flight-layer');
    const bagSelector = isPhone ? '.cart-tab .cart-icon' : '.desktop-cart-btn .desk-cart-icon';
    const bag = (isPhone ? page : document).querySelector(bagSelector);
    if (!layer || !bag) return;
    const origin = layer.getBoundingClientRect();
    const target = bag.getBoundingClientRect();
    if (!target.width) return;
    const animate = !matchMedia(reducedMotion).matches;
    if (scroller) {
      const edge = page.querySelector('.feedback-snackbar')?.getBoundingClientRect().top ?? origin.top;
      // The first add brings up the cart. Keep the new stepper within reach.
      const overlap = rect.bottom + 12 - edge;
      if (overlap > 0) scroller.scrollBy({ top: overlap, behavior: animate ? 'smooth' : 'instant' });
    }
    if (!animate) return;
    const dx = target.left + target.width / 2 - x;
    const dy = target.top + target.height / 2 - y;
    // Phone: lift past the bottom cart so the item always lands from above.
    // Website: the cart sits above the item, so arc a little higher than the cart and drop in.
    const rise = isPhone
      ? Math.min(y - 32, Math.max(0, -dy) + Math.min(112, 65 + Math.abs(dx) * .18))
      : Math.min(y - 8, Math.max(0, -dy) + Math.min(70, 36 + Math.abs(dx) * .06));
    const flight = document.createElement('span');
    flight.className = 'cart-flight';
    flight.style.left = (x - origin.left) + 'px';
    flight.style.top = (y - origin.top) + 'px';
    flight.style.setProperty('--dx', dx + 'px');
    flight.style.setProperty('--dy', dy + 'px');
    flight.style.setProperty('--rise', -rise + 'px');
    flight.style.setProperty('--tilt', dx < 0 ? '-15deg' : '15deg');
    // Longer trips on a wide screen get a little more time so the arc stays readable.
    if (!isPhone) flight.style.setProperty('--travel', Math.round(Math.min(820, 560 + Math.hypot(dx, dy) * .22)) + 'ms');
    const token = document.createElement('span');
    token.className = 'cart-flight-item';
    token.textContent = '+1';
    if (image) {
      const photo = new Image();
      photo.alt = '';
      photo.onerror = () => photo.remove();
      photo.src = image;
      token.append(photo);
    }
    flight.append(token);
    flight.onanimationend = event => {
      if (event.animationName !== 'cart-fall') return;
      flight.remove();
      if (matchMedia(reducedMotion).matches) return;
      // React may have replaced the icon since launch during rapid taps.
      const icon = (isPhone ? page : document).querySelector(bagSelector);
      icon?.animate?.([
        { transform: 'scale(1)' },
        { transform: 'translateY(2px) scale(1.22, .85)', offset: .26 },
        { transform: 'translateY(-2px) scale(.96, 1.13)', offset: .6 },
        { transform: 'scale(1)' },
      ], { duration: 270, easing: 'ease-out' });
      if (!isPhone) {
        document.querySelector('.desktop-cart-btn')?.animate?.([
          { boxShadow: '0 0 0 0 rgba(245, 166, 35, .55)' },
          { boxShadow: '0 0 0 10px rgba(245, 166, 35, 0)' },
        ], { duration: 420, easing: 'ease-out' });
      }
    };
    flight.onanimationcancel = () => flight.remove();
    if (layer.childElementCount >= 4) layer.firstElementChild?.remove();
    layer.append(flight);
  });
}
