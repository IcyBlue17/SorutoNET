"use client";

import { CollectionDetailView } from "@/components/collection-detail-view";
import { DetailModal } from "@/components/detail-modal";
import { LoadError } from "@/components/load-error";
import { ModalLoading } from "@/components/modal-loading";
import { useCatalog } from "@/lib/client/catalog-cache";
import { regionHref } from "@/lib/catalog/regions";
import type { RegionId } from "@/lib/catalog/types";
import type { CollectionDetailResult } from "@/lib/catalog/collections";

interface CollectionModalProps {
  region: RegionId;
  kind: string;
  id: number;
  onClose: () => void;
}

/** Opens a collection detail modal by fetching its detail from the API (used outside the collection grid). */
export function CollectionModal({ region, kind, id, onClose }: CollectionModalProps) {
  const { data, error, retry } = useCatalog<CollectionDetailResult>(
    `/api/v1/collections/${kind}/${id}?region=${region}`,
  );

  return (
    <DetailModal
      key={`${region}-${kind}-${id}`}
      className="max-w-3xl"
      label="收藏品详情"
      href={regionHref(`/collections/${kind}/${id}`, region)}
      onClose={onClose}
    >
      {data ? (
        <CollectionDetailView item={data} region={region} />
      ) : error ? (
        <LoadError message={error} onRetry={retry} />
      ) : (
        <ModalLoading label="正在加载收藏品…" />
      )}
    </DetailModal>
  );
}
