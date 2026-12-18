// Configuração inicial. Depois do primeiro "Salvar ajustes" no painel,
// o que vale é o que está salvo no banco (coleção "config").
export const PADRAO = {
  loja: "Pudim & Caramelo",
  slogan: "Lisinho, cremoso e feito com carinho",
  aviso: "🎄 Encomendas de fim de ano abertas!\n\n🎄 Natal: entrega 23/12 · pedidos até 19/12\n🥂 Ano Novo: entrega 30/12 · pedidos até 26/12\n\n📅 Em janeiro, entregamos todas as sextas. Precisa em outro dia? Escolha “Outra data”.",
  whatsapp: "5561982533178",
  instagram: "pudim_caramelo",
  pix: "(61) 98253-7831 (celular)",
  taxaEntregaTexto: "A taxa de entrega é calculada pelo endereço e a gente te informa pelo WhatsApp.",
  retiradaTexto: "Retirada no dia escolhido — combinamos o horário pelo WhatsApp.",
  pagamentos: ["Pix", "Cartão"],
  origens: ["Instagram", "Status do WhatsApp", "Indicação", "Já sou cliente", "Outro"],
  produtos: [
    { id: "80ml", nome: "Pudim 80 ml", preco: 8, serve: "individual", desc: "Perfeito pra sobremesa, lembrancinha ou kit de presente." },
    { id: "250ml", nome: "Pudim 250 ml", preco: 25, serve: "2 a 3 pessoas", desc: "Pra dividir (ou não 😄) depois do almoço." },
    { id: "1L", nome: "Pudim 1,1 litro", preco: 80, serve: "10 a 12 pessoas", desc: "A estrela da ceia, do aniversário e da reunião de família." },
  ],
  sabores: ["Tradicional"],
  categorias: ["Ingredientes", "Embalagens", "Gás / energia", "Entrega", "Divulgação", "Equipamentos", "Outros"],
  // ate = último dia para pedir (inclusive). cap = capacidade em pudins (0 = sem limite).
  datas: [
    { data: "2026-12-04", nome: "Sexta, 04/12", ate: "2026-12-03", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
    { data: "2026-12-11", nome: "Sexta, 11/12", ate: "2026-12-09", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
    { data: "2026-12-18", nome: "Sexta, 18/12", ate: "2026-12-16", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
    { data: "2026-12-23", nome: "Quarta, 23/12 · Natal 🎄", ate: "2026-12-19", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: true },
    { data: "2026-12-30", nome: "Quarta, 30/12 · Ano Novo 🥂", ate: "2026-12-26", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: true },
    { data: "2027-01-01", nome: "Sexta, 01/01", ate: "2026-12-30", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
    { data: "2027-01-08", nome: "Sexta, 08/01", ate: "2027-01-06", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
    { data: "2027-01-15", nome: "Sexta, 15/01", ate: "2027-01-13", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
    { data: "2027-01-22", nome: "Sexta, 22/01", ate: "2027-01-20", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
    { data: "2027-01-29", nome: "Sexta, 29/01", ate: "2027-01-27", cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
  ],
  // "Outra data": a pessoa escolhe qualquer dia de hoje em diante e a gente confirma pelo WhatsApp.
  outraData: true,
  // Meta do mês: soma TODOS os pedidos não cancelados entre campIni e campFim, de qualquer data.
  metaPudins: 0,
  metaValor: 1000,
  campIni: "2026-12-01",
  campFim: "2026-12-31",
};
