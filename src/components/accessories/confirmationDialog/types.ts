export interface IProps {
	isOpen: boolean;
	title: string;
	icon: string;
	info: React.ReactNode;
	primaryButtonLabel: string;
	secondaryButtonLabel?: string;
	handlePrimaryButtonClick: () => void;
	handleSecondaryButtonClick: () => void;
}
