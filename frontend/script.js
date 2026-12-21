
const contactForm = document.querySelector(".contact-form");

contactForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const inputs = contactForm.querySelectorAll("input");

    const name = inputs[0].value;
    const email = inputs[1].value;
    const subject = inputs[2].value;
    const message = contactForm.querySelector("textarea").value;

    const recipient = "kuongjinub@gmail.com";

    const emailBody =
        `Name: ${name}\n` +
        `Email: ${email}\n\n` +
        `Message: ${message}`;

    const gmailLink =
        "https://mail.google.com/mail/?view=cm&fs=1" +
        "&to=" + encodeURIComponent(recipient) +
        "&su=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(emailBody);

    window.open(gmailLink, "_blank");

});


// =================================
// LEER TECH MOBILE NAVIGATION
// =================================

const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

// Open and close mobile menu
menuToggle.addEventListener("click", function() {

    navLinks.classList.toggle("active");

    const isOpen = navLinks.classList.contains("active");

    menuToggle.textContent = isOpen ? "✕" : "☰";

    menuToggle.setAttribute("aria-expanded", isOpen);

    menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation" : "Open navigation"
    );

});

// Close menu after clicking a navigation link
navLinks.querySelectorAll("a").forEach(function(link) {

    link.addEventListener("click", function() {

        navLinks.classList.remove("active");

        menuToggle.textContent = "☰";

        menuToggle.setAttribute("aria-expanded", "false");

        menuToggle.setAttribute("aria-label", "Open navigation");

    });

});

// =================================
// LEER TECH SCROLL ANIMATIONS
// =================================

const animatedElements = document.querySelectorAll(
    ".about, .services, .projects, .contact, .service-card, .project-card"
);

const observer = new IntersectionObserver(function(entries) {

    entries.forEach(function(entry) {

        if (entry.isIntersecting) {

            entry.target.classList.add("visible");

            observer.unobserve(entry.target);

        }

    });

}, {
    threshold: 0.15
});

animatedElements.forEach(function(element) {

    element.classList.add("reveal");

    observer.observe(element);

});

// BACK TO TOP BUTTON
const backToTopButton = document.querySelector("#backToTop");

window.addEventListener("scroll", function() {
    if (window.scrollY > 300) {
        backToTopButton.classList.add("show");
    } else {
        backToTopButton.classList.remove("show");
    }
});

backToTopButton.addEventListener("click", function() {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});
// DARK / LIGHT MODE SWITCH
// DARK / LIGHT MODE SWITCH
const themeToggle = document.querySelector("#themeToggle");

// Load saved theme
const savedTheme = localStorage.getItem("leerTechTheme");

if (savedTheme === "light") {
    document.body.classList.add("light-mode");
    themeToggle.textContent = "☾";
} else {
    themeToggle.textContent = "☀";
}

// Switch theme
themeToggle.addEventListener("click", function() {
    document.body.classList.toggle("light-mode");

    const isLightMode = document.body.classList.contains("light-mode");

    themeToggle.textContent = isLightMode ? "☾" : "☀";

    localStorage.setItem(
        "leerTechTheme",
        isLightMode ? "light" : "dark"
    );
});

// BACK TO TOP BUTTON

const backToTop = document.getElementById("backToTop");

// Show button when scrolling down
window.addEventListener("scroll", function () {
    if (window.scrollY > 300) {
        backToTop.classList.add("show");
    } else {
        backToTop.classList.remove("show");
    }
});

// Scroll smoothly to the top
backToTop.addEventListener("click", function () {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});
