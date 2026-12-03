import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MessageBubble } from '../components/chat/MessageBubble.jsx';
import { ChatInput } from '../components/chat/ChatInput.jsx';
import { UploadZone } from '../components/documents/UploadZone.jsx';
import { DocumentList } from '../components/documents/DocumentList.jsx';

const sources = [
  { ref: 1, fileName: 'contrat.pdf', page: 4, similarity: 0.71, excerpt: 'Le préavis est de trois mois.' },
  { ref: 2, fileName: 'annexe.pdf', page: 2, similarity: 0.52, excerpt: 'Annexe tarifaire.' },
];

describe('MessageBubble', () => {
  it('affiche la réponse, les citations cliquables et les sources avec numéro de page', async () => {
    render(<MessageBubble index={0} message={{ role: 'assistant', found: true, content: 'Le préavis est de **trois mois** [1].', sources }} />);

    expect(screen.getByText('trois mois').tagName).toBe('STRONG');
    expect(screen.getByText('contrat.pdf')).toBeInTheDocument();
    expect(screen.getByText('p. 4')).toBeInTheDocument();
    expect(screen.getByText('Sources (2)')).toBeInTheDocument();

    Element.prototype.scrollIntoView = vi.fn();
    await userEvent.click(screen.getByRole('button', { name: 'Voir la source 1' }));
    expect(document.getElementById('msg-0-source-1').className).toContain('ring-2');
  });

  it('affiche un refus avec un style distinct et sans sources', () => {
    render(<MessageBubble index={1} message={{ role: 'assistant', found: false, content: 'Je ne trouve pas cette information.', sources: [] }} />);
    expect(screen.getByText('Je ne trouve pas cette information.').closest('div').className).toContain('amber');
    expect(screen.queryByText(/Sources/)).not.toBeInTheDocument();
  });

  it("n'interprète pas le HTML brut (protection XSS)", () => {
    render(<MessageBubble index={2} message={{ role: 'assistant', found: true, content: '<img src=x onerror="alert(1)">', sources: [] }} />);
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('ChatInput', () => {
  it('envoie avec Entrée, vide le champ si succès', async () => {
    const onSend = vi.fn().mockResolvedValue(true);
    render(<ChatInput onSend={onSend} disabled={false} documents={[]} />);

    const box = screen.getByLabelText('Votre question');
    await userEvent.type(box, 'Quel est le préavis ?{Enter}');

    expect(onSend).toHaveBeenCalledWith('Quel est le préavis ?', '');
    expect(box).toHaveValue('');
  });

  it("conserve la question si l'envoi échoue", async () => {
    const onSend = vi.fn().mockResolvedValue(false);
    render(<ChatInput onSend={onSend} disabled={false} documents={[]} />);
    const box = screen.getByLabelText('Votre question');
    await userEvent.type(box, 'Question{Enter}');
    expect(box).toHaveValue('Question');
  });

  it('permet de limiter la recherche à un document', async () => {
    const onSend = vi.fn().mockResolvedValue(true);
    render(<ChatInput onSend={onSend} disabled={false} documents={[{ id: 'd1', fileName: 'guide.pdf' }]} />);
    await userEvent.selectOptions(screen.getByLabelText('Documents à interroger'), 'd1');
    await userEvent.type(screen.getByLabelText('Votre question'), 'Q{Enter}');
    expect(onSend).toHaveBeenCalledWith('Q', 'd1');
  });

  it('désactive le bouton quand le champ est vide', () => {
    render(<ChatInput onSend={vi.fn()} disabled={false} documents={[]} />);
    expect(screen.getByRole('button', { name: /Envoyer/ })).toBeDisabled();
  });
});

describe('UploadZone', () => {
  it("ne transmet que les PDF et signale les fichiers ignorés", async () => {
    const onUpload = vi.fn();
    render(<UploadZone onUpload={onUpload} uploading={false} />);

    const pdf = new File(['%PDF'], 'rapport.pdf', { type: 'application/pdf' });
    const txt = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    await userEvent.upload(screen.getByTestId('file-input'), [pdf, txt], { applyAccept: false });

    expect(onUpload).toHaveBeenCalledWith([pdf]);
    expect(screen.getByText(/Ignorés.*notes\.txt/)).toBeInTheDocument();
  });
});

describe('DocumentList', () => {
  it('affiche les statistiques et supprime après confirmation', async () => {
    const onDelete = vi.fn();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(
      <DocumentList
        onDelete={onDelete}
        documents={[{ id: 'd1', fileName: 'guide.pdf', pageCount: 12, chunkCount: 40, size: 2048, createdAt: '2026-12-01T10:00:00Z' }]}
      />,
    );
    expect(screen.getByText(/12 pages · 40 chunks · 2 Ko/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer guide.pdf' }));
    expect(onDelete).toHaveBeenCalledWith('d1');
  });
});
