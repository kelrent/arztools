let tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]')
let tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))

const linkColor = document.querySelectorAll('.nav_link')
function colorLink(){
    if(linkColor){
        if (!this.classList.contains('disabled')) {
            linkColor.forEach(l=> l.classList.remove('active'))
            this.classList.add('active')
        }
    }
}
linkColor.forEach(l=> l.addEventListener('click', colorLink))

const changeTooltipsNavbar = (nav) => {
    tooltipList = [...tooltipTriggerList].map(function (tooltipTriggerEl) {
        let tooltip = new bootstrap.Tooltip(tooltipTriggerEl) 
        if (nav.hasClass('showbody') & !(window.innerWidth < 800)) {
            tooltip.disable() 
        } else {
            tooltip.enable()
        }
        return tooltip; 
    }) 
}

const showNavbar = (toggleId, navId, bodyId, headerId) =>{
    const toggle = $(toggleId),
    nav = $(navId),
    bodypd = $(bodyId),
    headerpd = $(headerId)

    const menuState = localStorage.getItem('menuState');

    if(toggle && nav && bodypd && headerpd){
        toggle.click(function() {
            nav.removeClass('first-open')
            bodypd.removeClass('first-open')
            nav.toggleClass('showbody')
            bodypd.toggleClass('body-pd')
            headerpd.toggleClass('body-pd')

            localStorage.setItem('menuState', (menuState == "open" ? "close" : "open"));
            changeTooltipsNavbar(nav)
        })
        changeTooltipsNavbar(nav)
    }
}
showNavbar('#header-toggle','#nav-bar','#body-pd','#header')

function round_info_noti(msg) {
	Lobibox.notify('info', {
		pauseDelayOnHover: true,
		size: 'mini',
		rounded: true,
        sound: false,
        continueDelayOnInactiveTab: false,
        position: 'top right',
		icon: 'fa-regular fa-info-circle',
		msg: msg
	});
}
function round_warning_noti(msg) {
	Lobibox.notify('warning', {
		pauseDelayOnHover: true,
		size: 'mini',
		rounded: true,
        sound: false,
        continueDelayOnInactiveTab: false,
        position: 'top right',
		icon: 'fa-solid fa-triangle-exclamation',
		msg: msg
	});
}
function round_error_noti(msg) {
	Lobibox.notify('error', {
		pauseDelayOnHover: true,
		size: 'mini',
		rounded: true,
        sound: false,
        continueDelayOnInactiveTab: false,
        position: 'top right',
		icon: 'fa-solid fa-circle-exclamation',
		msg: msg
	});
}
function round_success_noti(msg) {
	Lobibox.notify('success', {
		pauseDelayOnHover: true,
		size: 'mini',
		rounded: true,
        sound: false,
        continueDelayOnInactiveTab: false,
        position: 'top right',
		icon: 'fa-regular fa-check-circle',
		msg: msg
	});
}