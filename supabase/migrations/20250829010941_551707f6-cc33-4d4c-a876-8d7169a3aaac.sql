-- Inserir alguns clientes de exemplo para testar
INSERT INTO public.clientes (nome_empresa, tipo_negocio, responsavel, email, whatsapp, site, aprovado, observacoes) VALUES
('Tech Solutions LTDA', 'servico', 'João Silva', 'joao@techsolutions.com', '11999999999', 'https://techsolutions.com', false, 'Empresa de tecnologia especializada em desenvolvimento web'),
('E-commerce Fashion', 'ecommerce', 'Maria Santos', 'maria@fashionstore.com', '11888888888', 'https://fashionstore.com', false, 'Loja online de moda feminina'),
('Consultoria Empresarial', 'servico', 'Pedro Costa', 'pedro@consultoria.com', '11777777777', 'https://consultoria.com', true, 'Consultoria em gestão empresarial'),
('Loja Virtual Plus', 'ecommerce', 'Ana Oliveira', 'ana@lojavirtual.com', '11666666666', NULL, false, NULL),
('Agência Criativa', 'outro', 'Carlos Ferreira', 'carlos@agencia.com', '11555555555', 'https://agencia.com', true, 'Agência de marketing e publicidade');