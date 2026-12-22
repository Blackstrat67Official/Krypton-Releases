// evidenzia il download giusto per il sistema di chi visita
(function () {
  var ua = navigator.userAgent
  var os = /Windows/i.test(ua) ? 'windows' : /Mac/i.test(ua) ? 'mac' : /Linux/i.test(ua) && !/Android/i.test(ua) ? 'linux' : ''
  if (!os) return
  var card = document.querySelector('.dl[data-os="' + os + '"]')
  if (card) card.classList.add('dl--you')
  var link = card && card.querySelector('a[data-platform]')
  var hero = document.getElementById('hero-download')
  var names = { windows: 'Windows', mac: 'macOS', linux: 'Linux' }
  if (hero) {
    hero.textContent = 'Scarica per ' + names[os]
    if (link) hero.href = link.href
  }
})()
