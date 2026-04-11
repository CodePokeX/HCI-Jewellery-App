document.addEventListener('DOMContentLoaded', () => {
  initScrollReveals();
});

function initScrollReveals() {
  const options = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        // Unobserve after revealing
        observer.unobserve(entry.target);
      }
    });
  }, options);
  
  const revealElements = document.querySelectorAll('.reveal-up, .reveal-fade, .reveal-left, .reveal-right, .reveal-split, .stagger-children');
  revealElements.forEach(el => observer.observe(el));
}
