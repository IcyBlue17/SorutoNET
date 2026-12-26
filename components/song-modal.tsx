"use client";

import { DetailModal } from "@/components/detail-modal";
import { LoadError } from "@/components/load-error";
import { ModalLoading } from "@/components/modal-loading";
import { MusicDetailView } from "@/components/music-detail-view";
import { useCatalog } from "@/lib/client/catalog-cache";
import { regionHref } from "@/lib/catalog/regions";
import type { RegionId, SongDetail } from "@/lib/catalog/types";

interface SongModalProps {
  region: RegionId;
  songId: number;
  onClose: () => void;
}

/** Opens a song detail modal by fetching its detail from the API (used outside the music list). */
export function SongModal({ region, songId, onClose }: SongModalProps) {
  const { data, error, retry } = useCatalog<SongDetail>(`/api/v1/music/${songId}?region=${region}`);

  return (
    <DetailModal
      key={`${region}-${songId}`}
      className="max-w-4xl"
      label="乐曲详情"
      href={regionHref(`/music/${songId}`, region)}
      onClose={onClose}
    >
      {data ? (
        <MusicDetailView song={data} region={region} />
      ) : error ? (
        <LoadError message={error} onRetry={retry} />
      ) : (
        <ModalLoading label="正在加载乐曲…" />
      )}
    </DetailModal>
  );
}
