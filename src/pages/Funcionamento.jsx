import { Info, Settings, ShieldCheck, FileDown, PackageOpen, CalendarRange } from 'lucide-react'

export default function Funcionamento() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-xl bg-white shadow-sm border p-6 mb-6">
        <h2 className="text-xl font-semibold mb-3">Funcionamento</h2>
        <p className="text-sm text-midnight/80">Esta seção descreve como operar o sistema WM Locação: fluxos de trabalho, principais funcionalidades e orientações administrativas.</p>
      </div>

      <div className="rounded-xl bg-white shadow-sm border p-6 mb-6">
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><PackageOpen size={18}/> Fluxo de trabalho padrão</h3>
        <ol className="list-decimal ml-5 space-y-2 text-midnight/90">
          <li>Cadastre ou atualize os <strong>Kits</strong> com título, descrição, preço por dia e estoque.</li>
          <li>No menu <strong>Aluguéis</strong>, crie um novo aluguel selecionando kits, preenchendo dados do locatário e definindo datas de entrega e devolução.</li>
          <li>Acompanhe o status e alertas de devolução pendente; quando o item retornar, utilize <em>Marcar devolvido</em> para ajustar o estoque automaticamente.</li>
          <li>Use as opções de <em>ordenar</em> e <em>filtros</em> para localizar rapidamente registros.</li>
          <li>Gere relatórios em <strong>CSV</strong>, <strong>XLSX</strong> ou <strong>PDF</strong> conforme a necessidade de auditoria.</li>
        </ol>
      </div>

      <div className="rounded-xl bg-white shadow-sm border p-6 mb-6">
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><Settings size={18}/> Funcionalidades principais</h3>
        <ul className="list-disc ml-5 space-y-2 text-midnight/90">
          <li><strong>Kits</strong>: criar, editar, excluir, upload de imagem, controle de estoque e categorias.</li>
          <li><strong>Aluguéis</strong>: criar registros com cálculo automático de diárias, observação de auditoria para itens negociáveis, marcar devolvido e excluir.</li>
          <li><strong>Exportações</strong>: geração de <code>CSV</code>, <code>XLSX</code> e <code>PDF</code> com itens, diárias, valores estimados e status.</li>
          <li><strong>Configurações de aluguel</strong>: cobrar fins de semana e gerenciar feriados para cálculo de diárias.</li>
          <li><strong>Dashboard</strong>: visão de receita estimada, total de aluguéis, itens alugados, kits mais alugados e distribuição por categoria.</li>
        </ul>
      </div>

      <div className="rounded-xl bg-white shadow-sm border p-6 mb-6">
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><ShieldCheck size={18}/> Orientações administrativas</h3>
        <ul className="list-disc ml-5 space-y-2 text-midnight/90">
          <li><strong>Estoque</strong>: o estoque é decrementado na criação do aluguel e incrementado ao marcar devolvido. Mantenha os kits atualizados para evitar inconsistências.</li>
          <li><strong>Auditoria</strong>: itens com preço negociável exigem justificativa. Utilize o campo de observação para registrar responsável, motivo e contato.</li>
          <li><strong>Alertas</strong>: verifique a seção de alertas em Aluguéis para devoluções com data vencida.</li>
          <li><strong>Relatórios</strong>: exporte planilhas e PDFs para conciliações contábeis e prestação de contas.</li>
          <li><strong>Acesso</strong>: o Painel é restrito a usuários autenticados; utilize o botão <em>Sair</em> para encerrar sessões em dispositivos compartilhados.</li>
        </ul>
      </div>

      <div className="rounded-xl bg-white shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><Info size={18}/> Dicas de uso</h3>
        <ul className="list-disc ml-5 space-y-2 text-midnight/90">
          <li>Defina <em>feriados</em> nas configurações para cálculo correto das diárias.</li>
          <li>Padronize nomes de condomínios e apartamentos para facilitar buscas.</li>
          <li>Utilize o período correto no Dashboard ao comparar resultados entre meses.</li>
          <li>Realize backup periódico exportando os registros em <code>CSV</code> ou <code>XLSX</code>.</li>
        </ul>
      </div>
    </section>
  )
}