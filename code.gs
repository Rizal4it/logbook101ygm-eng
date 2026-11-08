function myFunction() {
  function doGet() {
  // Fungsi ini dipanggil ketika user membuka URL Web App
  return HtmlService.createHtmlOutputFromFile('Index')
      .setTitle('Log Book ENG') // Mengatur judul tab di browser
      .addMetaTag('viewport', 'width=device-width, initial-scale=1'); // Menjadikannya responsif di HP
}
}